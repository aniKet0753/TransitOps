import { Router, Response } from "express";
import { supabase } from "../supabase";
import { authenticateJWT, authorizeRoles, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// Get all fuel logs
router.get("/fuel", authenticateJWT, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const { data: logs, error } = await supabase
      .from("fuel_logs")
      .select(`
        *,
        vehicle:vehicles(*)
      `)
      .order("date", { ascending: false });

    if (error) {
      throw error;
    }

    return res.json(logs);
  } catch (err: any) {
    console.error("Error fetching fuel logs:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch fuel logs" });
  }
});

// Create fuel log
router.post("/fuel", authenticateJWT, authorizeRoles("Fleet Manager", "Driver", "Financial Analyst"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { vehicle_id, trip_id, liters, cost, date } = req.body;

  if (!vehicle_id || liters === undefined || cost === undefined || !date) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const { data: log, error } = await supabase
      .from("fuel_logs")
      .insert({
        vehicle_id,
        trip_id: trip_id || null,
        liters,
        cost,
        date
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return res.status(201).json(log);
  } catch (err: any) {
    console.error("Error creating fuel log:", err);
    return res.status(500).json({ error: err.message || "Failed to create fuel log" });
  }
});

// Get all general expenses
router.get("/other", authenticateJWT, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const { data: expenses, error } = await supabase
      .from("expenses")
      .select(`
        *,
        vehicle:vehicles(*)
      `)
      .order("date", { ascending: false });

    if (error) {
      throw error;
    }

    return res.json(expenses);
  } catch (err: any) {
    console.error("Error fetching expenses:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch expenses" });
  }
});

// Create general expense (tolls, maintenance, other)
router.post("/other", authenticateJWT, authorizeRoles("Fleet Manager", "Financial Analyst", "Driver"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { vehicle_id, trip_id, type, cost, date, description } = req.body;

  if (!vehicle_id || !type || cost === undefined || !date) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const { data: expense, error } = await supabase
      .from("expenses")
      .insert({
        vehicle_id,
        trip_id: trip_id || null,
        type,
        cost,
        date,
        description
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return res.status(201).json(expense);
  } catch (err: any) {
    console.error("Error creating expense:", err);
    return res.status(500).json({ error: err.message || "Failed to create expense" });
  }
});

export default router;
