import { Router, Response } from "express";
import { supabase } from "../supabase";
import { authenticateJWT, authorizeRoles, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// Get all trips
router.get("/", authenticateJWT, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const { data: trips, error } = await supabase
      .from("trips")
      .select(`
        *,
        vehicle:vehicles(*),
        driver:drivers(*)
      `)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return res.json(trips);
  } catch (err: any) {
    console.error("Error fetching trips:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch trips" });
  }
});

// Get trip by ID
router.get("/:id", authenticateJWT, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;

  try {
    const { data: trip, error } = await supabase
      .from("trips")
      .select(`
        *,
        vehicle:vehicles(*),
        driver:drivers(*)
      `)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    return res.json(trip);
  } catch (err: any) {
    console.error("Error fetching trip:", err);
    return res.status(500).json({ error: err.message || "Failed to fetch trip" });
  }
});

// Create a trip (Draft)
router.post("/", authenticateJWT, authorizeRoles("Fleet Manager", "Driver"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, revenue } = req.body;

  if (!source || !destination || !vehicle_id || !driver_id || cargo_weight === undefined || planned_distance === undefined) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // 1. Fetch vehicle
    const { data: vehicle, error: vehicleErr } = await supabase
      .from("vehicles")
      .select("*")
      .eq("id", vehicle_id)
      .maybeSingle();

    if (vehicleErr || !vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    // 2. Fetch driver
    const { data: driver, error: driverErr } = await supabase
      .from("drivers")
      .select("*")
      .eq("id", driver_id)
      .maybeSingle();

    if (driverErr || !driver) {
      return res.status(404).json({ error: "Driver not found" });
    }

    // 3. Validate cargo weight
    if (Number(cargo_weight) > Number(vehicle.max_load_capacity)) {
      return res.status(400).json({
        error: `Cargo weight (${cargo_weight} kg) exceeds vehicle's maximum load capacity (${vehicle.max_load_capacity} kg)`
      });
    }

    // Create the trip as Draft
    const { data: trip, error: insertErr } = await supabase
      .from("trips")
      .insert({
        source,
        destination,
        vehicle_id,
        driver_id,
        cargo_weight,
        planned_distance,
        revenue: revenue || 0,
        status: "Draft"
      })
      .select()
      .single();

    if (insertErr) {
      throw insertErr;
    }

    return res.status(201).json(trip);
  } catch (err: any) {
    console.error("Error creating trip:", err);
    return res.status(500).json({ error: err.message || "Failed to create trip" });
  }
});

// Dispatch a trip
router.put("/:id/dispatch", authenticateJWT, authorizeRoles("Fleet Manager", "Driver"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;

  try {
    // Fetch the trip
    const { data: trip, error: tripErr } = await supabase
      .from("trips")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (tripErr || !trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    if (trip.status !== "Draft") {
      return res.status(400).json({ error: "Only Draft trips can be dispatched" });
    }

    // Fetch vehicle
    const { data: vehicle, error: vehicleErr } = await supabase
      .from("vehicles")
      .select("*")
      .eq("id", trip.vehicle_id)
      .maybeSingle();

    if (vehicleErr || !vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    // Fetch driver
    const { data: driver, error: driverErr } = await supabase
      .from("drivers")
      .select("*")
      .eq("id", trip.driver_id)
      .maybeSingle();

    if (driverErr || !driver) {
      return res.status(404).json({ error: "Driver not found" });
    }

    // Validation: Retired or In Shop vehicles must never appear in dispatch
    if (vehicle.status === "Retired" || vehicle.status === "In Shop") {
      return res.status(400).json({ error: `Vehicle is currently in '${vehicle.status}' status and cannot be dispatched` });
    }

    // Validation: Vehicle already On Trip cannot be assigned
    if (vehicle.status === "On Trip") {
      return res.status(400).json({ error: "Vehicle is currently On Trip" });
    }

    // Validation: Drivers with expired licenses or Suspended status cannot be assigned
    if (driver.status === "Suspended") {
      return res.status(400).json({ error: "Driver is currently Suspended" });
    }

    const expiryDate = new Date(driver.license_expiry_date);
    const today = new Date();
    today.setHours(0,0,0,0);
    if (expiryDate < today) {
      return res.status(400).json({ error: `Driver license has expired on ${driver.license_expiry_date}` });
    }

    // Validation: Driver already On Trip cannot be assigned
    if (driver.status === "On Trip") {
      return res.status(400).json({ error: "Driver is currently On Trip" });
    }

    // Update vehicle status -> On Trip
    const { error: vehUpdateErr } = await supabase
      .from("vehicles")
      .update({ status: "On Trip" })
      .eq("id", vehicle.id);

    if (vehUpdateErr) throw vehUpdateErr;

    // Update driver status -> On Trip
    const { error: drvUpdateErr } = await supabase
      .from("drivers")
      .update({ status: "On Trip" })
      .eq("id", driver.id);

    if (drvUpdateErr) throw drvUpdateErr;

    // Update trip status -> Dispatched
    const { data: updatedTrip, error: tripUpdateErr } = await supabase
      .from("trips")
      .update({ status: "Dispatched" })
      .eq("id", id)
      .select()
      .single();

    if (tripUpdateErr) throw tripUpdateErr;

    return res.json(updatedTrip);
  } catch (err: any) {
    console.error("Error dispatching trip:", err);
    return res.status(500).json({ error: err.message || "Failed to dispatch trip" });
  }
});

// Complete a trip
router.put("/:id/complete", authenticateJWT, authorizeRoles("Fleet Manager", "Driver"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;
  const { actual_distance, fuel_consumed, fuel_cost, revenue } = req.body;

  if (actual_distance === undefined || fuel_consumed === undefined || fuel_cost === undefined || revenue === undefined) {
    return res.status(400).json({ error: "Missing completion fields (actual_distance, fuel_consumed, fuel_cost, revenue)" });
  }

  try {
    // Fetch the trip
    const { data: trip, error: tripErr } = await supabase
      .from("trips")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (tripErr || !trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    if (trip.status !== "Dispatched") {
      return res.status(400).json({ error: "Only Dispatched trips can be completed" });
    }

    // Fetch vehicle
    const { data: vehicle, error: vehicleErr } = await supabase
      .from("vehicles")
      .select("odometer")
      .eq("id", trip.vehicle_id)
      .maybeSingle();

    if (vehicleErr || !vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    const newOdometer = Number(vehicle.odometer) + Number(actual_distance);

    // Update vehicle: status -> Available, update odometer
    const { error: vehUpdateErr } = await supabase
      .from("vehicles")
      .update({
        status: "Available",
        odometer: newOdometer
      })
      .eq("id", trip.vehicle_id);

    if (vehUpdateErr) throw vehUpdateErr;

    // Update driver: status -> Available
    const { error: drvUpdateErr } = await supabase
      .from("drivers")
      .update({ status: "Available" })
      .eq("id", trip.driver_id);

    if (drvUpdateErr) throw drvUpdateErr;

    // Create a Fuel Log
    if (Number(fuel_consumed) > 0) {
      const { error: fuelLogErr } = await supabase
        .from("fuel_logs")
        .insert({
          vehicle_id: trip.vehicle_id,
          trip_id: trip.id,
          liters: fuel_consumed,
          cost: fuel_cost,
          date: new Date().toISOString().split("T")[0]
        });

      if (fuelLogErr) throw fuelLogErr;
    }

    // Update trip status -> Completed, set actuals and revenue
    const { data: updatedTrip, error: tripUpdateErr } = await supabase
      .from("trips")
      .update({
        status: "Completed",
        actual_distance,
        fuel_consumed,
        revenue,
        completed_at: new Date().toISOString()
      })
      .eq("id", id)
      .select()
      .single();

    if (tripUpdateErr) throw tripUpdateErr;

    return res.json(updatedTrip);
  } catch (err: any) {
    console.error("Error completing trip:", err);
    return res.status(500).json({ error: err.message || "Failed to complete trip" });
  }
});

// Cancel a dispatched trip
router.put("/:id/cancel", authenticateJWT, authorizeRoles("Fleet Manager", "Driver"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;

  try {
    // Fetch the trip
    const { data: trip, error: tripErr } = await supabase
      .from("trips")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (tripErr || !trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    if (trip.status !== "Dispatched") {
      return res.status(400).json({ error: "Only Dispatched trips can be cancelled" });
    }

    // Update vehicle: status -> Available
    const { error: vehUpdateErr } = await supabase
      .from("vehicles")
      .update({ status: "Available" })
      .eq("id", trip.vehicle_id);

    if (vehUpdateErr) throw vehUpdateErr;

    // Update driver: status -> Available
    const { error: drvUpdateErr } = await supabase
      .from("drivers")
      .update({ status: "Available" })
      .eq("id", trip.driver_id);

    if (drvUpdateErr) throw drvUpdateErr;

    // Update trip status -> Cancelled
    const { data: updatedTrip, error: tripUpdateErr } = await supabase
      .from("trips")
      .update({ status: "Cancelled" })
      .eq("id", id)
      .select()
      .single();

    if (tripUpdateErr) throw tripUpdateErr;

    return res.json(updatedTrip);
  } catch (err: any) {
    console.error("Error cancelling trip:", err);
    return res.status(500).json({ error: err.message || "Failed to cancel trip" });
  }
});

// Delete a trip
router.delete("/:id", authenticateJWT, authorizeRoles("Fleet Manager"), async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;

  try {
    const { data: trip, error: fetchErr } = await supabase
      .from("trips")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    // If trip was Dispatched, we must restore vehicle/driver status to Available
    if (trip.status === "Dispatched") {
      await supabase.from("vehicles").update({ status: "Available" }).eq("id", trip.vehicle_id);
      await supabase.from("drivers").update({ status: "Available" }).eq("id", trip.driver_id);
    }

    const { error } = await supabase.from("trips").delete().eq("id", id);

    if (error) {
      throw error;
    }

    return res.json({ message: "Trip deleted successfully" });
  } catch (err: any) {
    console.error("Error deleting trip:", err);
    return res.status(500).json({ error: err.message || "Failed to delete trip" });
  }
});

export default router;
