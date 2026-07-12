import { Router, Response } from "express";
import { supabase } from "../supabase";
import { authenticateJWT, authorizeRoles, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// Get all drivers
router.get("/", authenticateJWT, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const { data: drivers, error } = await supabase
      .from("drivers")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      throw error;
    }

    return res.json(drivers);
  } catch (err: any) {
    console.error("Error fetching drivers:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch drivers" });
  }
});

// Get driver by ID
router.get("/:id", authenticateJWT, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;

  try {
    const { data: driver, error } = await supabase
      .from("drivers")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!driver) {
      return res.status(404).json({ error: "Driver not found" });
    }

    return res.json(driver);
  } catch (err: any) {
    console.error("Error fetching driver:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch driver" });
  }
});

// Create driver
router.post("/", authenticateJWT, authorizeRoles("Fleet Manager", "Safety Officer"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { name, license_number, license_category, license_expiry_date, contact_number, safety_score, status } = req.body;

  if (!name || !license_number || !license_category || !license_expiry_date || !contact_number) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // Check if license number is unique
    const { data: existing, error: checkError } = await supabase
      .from("drivers")
      .select("id")
      .eq("license_number", license_number)
      .maybeSingle();

    if (existing) {
      return res.status(400).json({ error: "Driver license number must be unique" });
    }

    const { data: driver, error } = await supabase
      .from("drivers")
      .insert({
        name,
        license_number,
        license_category,
        license_expiry_date,
        contact_number,
        safety_score: safety_score !== undefined ? safety_score : 100,
        status: status || "Available"
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return res.status(201).json(driver);
  } catch (err: any) {
    console.error("Error creating driver:", err);
    return res.status(500).json({ error: err.message || "Failed to create driver" });
  }
});

// Update driver
router.put("/:id", authenticateJWT, authorizeRoles("Fleet Manager", "Safety Officer"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;
  const { name, license_number, license_category, license_expiry_date, contact_number, safety_score, status } = req.body;

  try {
    const { data: existing, error: fetchError } = await supabase
      .from("drivers")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return res.status(404).json({ error: "Driver not found" });
    }

    // Check license uniqueness if it's changing
    if (license_number && license_number !== existing.license_number) {
      const { data: conflict, error: checkError } = await supabase
        .from("drivers")
        .select("id")
        .eq("license_number", license_number)
        .maybeSingle();

      if (conflict) {
        return res.status(400).json({ error: "Driver license number must be unique" });
      }
    }

    const { data: driver, error } = await supabase
      .from("drivers")
      .update({
        name,
        license_number,
        license_category,
        license_expiry_date,
        contact_number,
        safety_score,
        status
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return res.json(driver);
  } catch (err: any) {
    console.error("Error updating driver:", err);
    return res.status(500).json({ error: err.message || "Failed to update driver" });
  }
});

// Delete driver
router.delete("/:id", authenticateJWT, authorizeRoles("Fleet Manager", "Safety Officer"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;

  try {
    const { data: existing, error: fetchError } = await supabase
      .from("drivers")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return res.status(404).json({ error: "Driver not found" });
    }

    const { error } = await supabase.from("drivers").delete().eq("id", id);

    if (error) {
      throw error;
    }

    return res.json({ message: "Driver deleted successfully" });
  } catch (err: any) {
    console.error("Error deleting driver:", err);
    return res.status(500).json({ error: err.message || "Failed to delete driver" });
  }
});

export default router;
