import { Router, Response } from "express";
import { supabase } from "../supabase";
import { authenticateJWT, authorizeRoles, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// Get all maintenance logs
router.get("/", authenticateJWT, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const { data: logs, error } = await supabase
      .from("maintenance_logs")
      .select(`
        *,
        vehicle:vehicles(*)
      `)
      .order("start_date", { ascending: false });

    if (error) {
      throw error;
    }

    return res.json(logs);
  } catch (err: any) {
    console.error("Error fetching maintenance logs:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch maintenance logs" });
  }
});

// Create active maintenance record
router.post("/", authenticateJWT, authorizeRoles("Fleet Manager"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { vehicle_id, description, cost, start_date } = req.body;

  if (!vehicle_id || !description || cost === undefined || !start_date) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // 1. Fetch vehicle status
    const { data: vehicle, error: vehErr } = await supabase
      .from("vehicles")
      .select("status")
      .eq("id", vehicle_id)
      .maybeSingle();

    if (vehErr || !vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    if (vehicle.status === "On Trip") {
      return res.status(400).json({ error: "Cannot send vehicle to maintenance while it is On Trip" });
    }

    // 2. Insert maintenance log
    const { data: log, error: logErr } = await supabase
      .from("maintenance_logs")
      .insert({
        vehicle_id,
        description,
        cost,
        start_date,
        status: "Open"
      })
      .select()
      .single();

    if (logErr) throw logErr;

    // 3. Automatically update vehicle status to "In Shop"
    const { error: updateErr } = await supabase
      .from("vehicles")
      .update({ status: "In Shop" })
      .eq("id", vehicle_id);

    if (updateErr) throw updateErr;

    return res.status(201).json(log);
  } catch (err: any) {
    console.error("Error creating maintenance log:", err);
    return res.status(500).json({ error: err.message || "Failed to create maintenance log" });
  }
});

// Close maintenance record
router.put("/:id/close", authenticateJWT, authorizeRoles("Fleet Manager"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;
  const { end_date, cost } = req.body;

  if (!end_date || cost === undefined) {
    return res.status(400).json({ error: "Missing end_date or cost for closing maintenance" });
  }

  try {
    // 1. Fetch log details
    const { data: log, error: logErr } = await supabase
      .from("maintenance_logs")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (logErr || !log) {
      return res.status(404).json({ error: "Maintenance log not found" });
    }

    if (log.status === "Closed") {
      return res.status(400).json({ error: "Maintenance log is already closed" });
    }

    // 2. Fetch vehicle status
    const { data: vehicle, error: vehErr } = await supabase
      .from("vehicles")
      .select("status")
      .eq("id", log.vehicle_id)
      .maybeSingle();

    if (vehErr || !vehicle) {
      return res.status(404).json({ error: "Vehicle associated with this log was not found" });
    }

    // 3. Update maintenance log status to Closed
    const { data: updatedLog, error: updateLogErr } = await supabase
      .from("maintenance_logs")
      .update({
        status: "Closed",
        end_date,
        cost
      })
      .eq("id", id)
      .select()
      .single();

    if (updateLogErr) throw updateLogErr;

    // 4. Record expense for maintenance
    await supabase.from("expenses").insert({
      vehicle_id: log.vehicle_id,
      type: "Maintenance",
      cost,
      date: end_date,
      description: `Closed maintenance: ${log.description}`
    });

    // 5. Restore vehicle to "Available" unless it is retired
    if (vehicle.status !== "Retired") {
      const { error: updateVehErr } = await supabase
        .from("vehicles")
        .update({ status: "Available" })
        .eq("id", log.vehicle_id);

      if (updateVehErr) throw updateVehErr;
    }

    return res.json(updatedLog);
  } catch (err: any) {
    console.error("Error closing maintenance log:", err);
    return res.status(500).json({ error: err.message || "Failed to close maintenance log" });
  }
});

export default router;
