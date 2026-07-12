import { Router, Response } from "express";
import { supabase } from "../supabase";
import { authenticateJWT, authorizeRoles, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// Get all vehicles (with filters for type, status, region)
router.get("/", authenticateJWT, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { type, status, region } = req.query;

  try {
    let query = supabase.from("vehicles").select("*");

    if (type) {
      query = query.eq("type", type);
    }
    if (status) {
      query = query.eq("status", status);
    }
    if (region) {
      query = query.eq("region", region);
    }

    const { data: vehicles, error } = await query.order("registration_number", { ascending: true });

    if (error) {
      throw error;
    }

    return res.json(vehicles);
  } catch (err: any) {
    console.error("Error fetching vehicles:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch vehicles" });
  }
});

// Get a vehicle by ID
router.get("/:id", authenticateJWT, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;

  try {
    const { data: vehicle, error } = await supabase
      .from("vehicles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    return res.json(vehicle);
  } catch (err: any) {
    console.error("Error fetching vehicle:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch vehicle" });
  }
});

// Create a vehicle
router.post("/", authenticateJWT, authorizeRoles("Fleet Manager"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { registration_number, name_model, type, max_load_capacity, odometer, acquisition_cost, status, region } = req.body;

  if (!registration_number || !name_model || !type || max_load_capacity === undefined || odometer === undefined || acquisition_cost === undefined) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // Check uniqueness of registration_number
    const { data: existing, error: checkError } = await supabase
      .from("vehicles")
      .select("id")
      .eq("registration_number", registration_number)
      .maybeSingle();

    if (existing) {
      return res.status(400).json({ error: "Vehicle registration number must be unique" });
    }

    const { data: vehicle, error } = await supabase
      .from("vehicles")
      .insert({
        registration_number,
        name_model,
        type,
        max_load_capacity,
        odometer,
        acquisition_cost,
        status: status || "Available",
        region
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return res.status(201).json(vehicle);
  } catch (err: any) {
    console.error("Error creating vehicle:", err);
    return res.status(500).json({ error: err.message || "Failed to create vehicle" });
  }
});

// Update a vehicle
router.put("/:id", authenticateJWT, authorizeRoles("Fleet Manager"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;
  const { registration_number, name_model, type, max_load_capacity, odometer, acquisition_cost, status, region } = req.body;

  try {
    // Get existing vehicle
    const { data: existing, error: fetchError } = await supabase
      .from("vehicles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    // Check registration number uniqueness if it is changing
    if (registration_number && registration_number !== existing.registration_number) {
      const { data: conflict, error: checkError } = await supabase
        .from("vehicles")
        .select("id")
        .eq("registration_number", registration_number)
        .maybeSingle();

      if (conflict) {
        return res.status(400).json({ error: "Vehicle registration number must be unique" });
      }
    }

    const { data: vehicle, error } = await supabase
      .from("vehicles")
      .update({
        registration_number,
        name_model,
        type,
        max_load_capacity,
        odometer,
        acquisition_cost,
        status,
        region
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return res.json(vehicle);
  } catch (err: any) {
    console.error("Error updating vehicle:", err);
    return res.status(500).json({ error: err.message || "Failed to update vehicle" });
  }
});

// Delete a vehicle
router.delete("/:id", authenticateJWT, authorizeRoles("Fleet Manager"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;

  try {
    const { data: existing, error: fetchError } = await supabase
      .from("vehicles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    const { error } = await supabase.from("vehicles").delete().eq("id", id);

    if (error) {
      throw error;
    }

    return res.json({ message: "Vehicle deleted successfully" });
  } catch (err: any) {
    console.error("Error deleting vehicle:", err);
    return res.status(500).json({ error: err.message || "Failed to delete vehicle" });
  }
});

export default router;
