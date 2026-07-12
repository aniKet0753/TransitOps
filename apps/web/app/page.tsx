"use client";

import React, { useState, useEffect } from "react";
import { 
  Truck, 
  User, 
  Navigation, 
  Wrench, 
  DollarSign, 
  BarChart2, 
  LayoutDashboard, 
  LogOut, 
  Plus, 
  CheckCircle, 
  AlertTriangle, 
  Download, 
  Fuel,
  Lock,
  Mail,
  UserCheck
} from "lucide-react";

// API helper
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
const getApiUrl = (endpoint: string) => {
  return `${API_URL}${endpoint}`.replace(/([^:]\/)\/+/g, "$1");
};

interface UserInfo {
  id: string;
  email: string;
  role: string;
}

interface Vehicle {
  id: string;
  registration_number: string;
  name_model: string;
  type: string;
  max_load_capacity: number;
  odometer: number;
  acquisition_cost: number;
  status: string;
  region?: string;
  created_at?: string;
}

interface Driver {
  id: string;
  name: string;
  license_number: string;
  license_category: string;
  license_expiry_date: string;
  contact_number: string;
  safety_score: number;
  status: string;
  created_at?: string;
}

interface Trip {
  id: string;
  source: string;
  destination: string;
  vehicle_id: string;
  driver_id: string;
  cargo_weight: number;
  planned_distance: number;
  actual_distance?: number;
  fuel_consumed?: number;
  revenue: number;
  status: string;
  created_at?: string;
  completed_at?: string;
  vehicle?: Vehicle;
  driver?: Driver;
}

interface MaintenanceLog {
  id: string;
  vehicle_id: string;
  description: string;
  cost: number;
  start_date: string;
  end_date?: string;
  status: string;
  created_at?: string;
  vehicle?: Vehicle;
}

interface FuelLog {
  id: string;
  vehicle_id: string;
  trip_id?: string;
  liters: number;
  cost: number;
  date: string;
  created_at?: string;
  vehicle?: Vehicle;
}

interface Expense {
  id: string;
  vehicle_id: string;
  trip_id?: string;
  type: string;
  cost: number;
  date: string;
  description?: string;
  created_at?: string;
  vehicle?: Vehicle;
}

interface Kpis {
  totalVehicles: number;
  activeVehicles: number;
  availableVehicles: number;
  vehiclesInMaintenance: number;
  retiredVehicles: number;
  activeTrips: number;
  pendingTrips: number;
  driversOnDuty: number;
  fleetUtilization: number;
}

interface VehicleReport {
  vehicleId: string;
  registrationNumber: string;
  nameModel: string;
  type: string;
  acquisitionCost: number;
  odometer: number;
  status: string;
  region?: string;
  totalTrips: number;
  totalDistance: number;
  totalLiters: number;
  fuelEfficiency: number;
  totalRevenue: number;
  totalFuelCost: number;
  totalMaintenanceCost: number;
  totalOtherCost: number;
  operationalCost: number;
  roi: number;
}

interface ReportsData {
  summary: {
    totalDistance: number;
    totalFuelCost: number;
    totalMaintenanceCost: number;
    totalRevenue: number;
    totalOperationalCost: number;
    averageRoi: number;
  };
  vehicles: VehicleReport[];
}

export default function Home() {
  // Auth state
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authRole, setAuthRole] = useState("Fleet Manager");
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  // UI state
  const [activeTab, setActiveTab] = useState("dashboard");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Data states
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [kpis, setKpis] = useState<Kpis>({
    totalVehicles: 0,
    activeVehicles: 0,
    availableVehicles: 0,
    vehiclesInMaintenance: 0,
    retiredVehicles: 0,
    activeTrips: 0,
    pendingTrips: 0,
    driversOnDuty: 0,
    fleetUtilization: 0
  });
  const [reportsData, setReportsData] = useState<ReportsData>({
    summary: {
      totalDistance: 0,
      totalFuelCost: 0,
      totalMaintenanceCost: 0,
      totalRevenue: 0,
      totalOperationalCost: 0,
      averageRoi: 0
    },
    vehicles: []
  });

  // Filters for KPIs & Dashboard
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterRegion, setFilterRegion] = useState("");

  // Modals state
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [vehicleForm, setVehicleForm] = useState({
    registration_number: "",
    name_model: "",
    type: "Truck",
    max_load_capacity: "",
    odometer: "0",
    acquisition_cost: "",
    status: "Available",
    region: ""
  });

  const [showDriverModal, setShowDriverModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [driverForm, setDriverForm] = useState({
    name: "",
    license_number: "",
    license_category: "Class A",
    license_expiry_date: "",
    contact_number: "",
    safety_score: "100",
    status: "Available"
  });

  const [showTripModal, setShowTripModal] = useState(false);
  const [tripForm, setTripForm] = useState({
    source: "",
    destination: "",
    vehicle_id: "",
    driver_id: "",
    cargo_weight: "",
    planned_distance: "",
    revenue: "0"
  });

  const [showCompleteTripModal, setShowCompleteTripModal] = useState<Trip | null>(null);
  const [completeForm, setCompleteForm] = useState({
    actual_distance: "",
    fuel_consumed: "",
    fuel_cost: "",
    revenue: ""
  });

  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [maintenanceForm, setMaintenanceForm] = useState({
    vehicle_id: "",
    description: "",
    cost: "0",
    start_date: ""
  });

  const [showCloseMaintenanceModal, setShowCloseMaintenanceModal] = useState<MaintenanceLog | null>(null);
  const [closeMaintenanceForm, setCloseMaintenanceForm] = useState({
    end_date: "",
    cost: ""
  });

  const [showFuelModal, setShowFuelModal] = useState(false);
  const [fuelForm, setFuelForm] = useState({
    vehicle_id: "",
    trip_id: "",
    liters: "",
    cost: "",
    date: ""
  });

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    vehicle_id: "",
    trip_id: "",
    type: "Toll",
    cost: "",
    date: "",
    description: ""
  });

  // Load token on mount
  useEffect(() => {
    const savedToken = localStorage.getItem("transitops_token");
    const savedUser = localStorage.getItem("transitops_user");
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // Fetch data on tab change or filters change
  useEffect(() => {
    if (!token) return;

    const fetchDashboardKPIs = async () => {
      try {
        let endpoint = `/api/dashboard/kpis?`;
        if (filterType) endpoint += `type=${filterType}&`;
        if (filterStatus) endpoint += `status=${filterStatus}&`;
        if (filterRegion) endpoint += `region=${filterRegion}&`;
        const data = await fetchWithAuth(endpoint);
        setKpis(data);
      } catch (err: unknown) {
        console.error(err);
      }
    };

    const fetchReports = async () => {
      try {
        const data = await fetchWithAuth("/api/dashboard/reports");
        setReportsData(data);
      } catch (err: unknown) {
        console.error(err);
      }
    };

    const fetchVehicles = async () => {
      try {
        const data = await fetchWithAuth("/api/vehicles");
        setVehicles(data);
      } catch (err: unknown) {
        console.error(err);
      }
    };

    const fetchDrivers = async () => {
      try {
        const data = await fetchWithAuth("/api/drivers");
        setDrivers(data);
      } catch (err: unknown) {
        console.error(err);
      }
    };

    const fetchTrips = async () => {
      try {
        const data = await fetchWithAuth("/api/trips");
        setTrips(data);
      } catch (err: unknown) {
        console.error(err);
      }
    };

    const fetchMaintenanceLogs = async () => {
      try {
        const data = await fetchWithAuth("/api/maintenance");
        setMaintenanceLogs(data);
      } catch (err: unknown) {
        console.error(err);
      }
    };

    const fetchFuelLogs = async () => {
      try {
        const data = await fetchWithAuth("/api/expenses/fuel");
        setFuelLogs(data);
      } catch (err: unknown) {
        console.error(err);
      }
    };

    const fetchExpenses = async () => {
      try {
        const data = await fetchWithAuth("/api/expenses/other");
        setExpenses(data);
      } catch (err: unknown) {
        console.error(err);
      }
    };

    fetchDashboardKPIs();
    fetchReports();
    fetchVehicles();
    fetchDrivers();
    fetchTrips();
    fetchMaintenanceLogs();
    fetchFuelLogs();
    fetchExpenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, activeTab, filterType, filterStatus, filterRegion]);

  // Auth operations
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");

    const endpoint = isRegistering ? "/api/auth/register" : "/api/auth/login";
    const payload = isRegistering 
      ? { email: authEmail, password: authPassword, role: authRole }
      : { email: authEmail, password: authPassword };

    try {
      const res = await fetch(getApiUrl(endpoint), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      if (isRegistering) {
        setAuthSuccess("Registration successful! Please login.");
        setIsRegistering(false);
      } else {
        localStorage.setItem("transitops_token", data.token);
        localStorage.setItem("transitops_user", JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setAuthError(err.message);
      } else {
        setAuthError("Failed to authenticate user");
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("transitops_token");
    localStorage.removeItem("transitops_user");
    setToken(null);
    setUser(null);
    setActiveTab("dashboard");
  };

  // API Call Wrapper
  const fetchWithAuth = async (endpoint: string, options: RequestInit = {}) => {
    const headers = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      ...(options.headers || {})
    };
    const res = await fetch(getApiUrl(endpoint), { ...options, headers });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "API Request failed");
    }
    return data;
  };

  // Fetch helper triggers
  const triggerFetchData = async () => {
    try {
      const v = await fetchWithAuth("/api/vehicles");
      setVehicles(v);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const triggerFetchDrivers = async () => {
    try {
      const d = await fetchWithAuth("/api/drivers");
      setDrivers(d);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const triggerFetchTrips = async () => {
    try {
      const t = await fetchWithAuth("/api/trips");
      setTrips(t);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const triggerFetchMaintenance = async () => {
    try {
      const m = await fetchWithAuth("/api/maintenance");
      setMaintenanceLogs(m);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const triggerFetchFuel = async () => {
    try {
      const f = await fetchWithAuth("/api/expenses/fuel");
      setFuelLogs(f);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const triggerFetchExpenses = async () => {
    try {
      const e = await fetchWithAuth("/api/expenses/other");
      setExpenses(e);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const triggerFetchKPIsAndReports = async () => {
    try {
      let endpoint = `/api/dashboard/kpis?`;
      if (filterType) endpoint += `type=${filterType}&`;
      if (filterStatus) endpoint += `status=${filterStatus}&`;
      if (filterRegion) endpoint += `region=${filterRegion}&`;
      const kpiData = await fetchWithAuth(endpoint);
      setKpis(kpiData);
      
      const repData = await fetchWithAuth("/api/dashboard/reports");
      setReportsData(repData);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  // Vehicles Submit
  const handleVehicleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const payload = {
        ...vehicleForm,
        max_load_capacity: Number(vehicleForm.max_load_capacity),
        odometer: Number(vehicleForm.odometer),
        acquisition_cost: Number(vehicleForm.acquisition_cost)
      };

      if (editingVehicle) {
        await fetchWithAuth(`/api/vehicles/${editingVehicle.id}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        setSuccessMsg("Vehicle updated successfully");
      } else {
        await fetchWithAuth("/api/vehicles", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccessMsg("Vehicle created successfully");
      }
      setShowVehicleModal(false);
      setEditingVehicle(null);
      triggerFetchData();
      triggerFetchKPIsAndReports();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to save vehicle details");
      }
    }
  };

  // Driver Submit
  const handleDriverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const payload = {
        ...driverForm,
        safety_score: Number(driverForm.safety_score)
      };

      if (editingDriver) {
        await fetchWithAuth(`/api/drivers/${editingDriver.id}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        setSuccessMsg("Driver updated successfully");
      } else {
        await fetchWithAuth("/api/drivers", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccessMsg("Driver registered successfully");
      }
      setShowDriverModal(false);
      setEditingDriver(null);
      triggerFetchDrivers();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to save driver details");
      }
    }
  };

  // Trip Submit
  const handleTripSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const payload = {
        ...tripForm,
        cargo_weight: Number(tripForm.cargo_weight),
        planned_distance: Number(tripForm.planned_distance),
        revenue: Number(tripForm.revenue)
      };
      await fetchWithAuth("/api/trips", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setSuccessMsg("Trip created successfully as Draft");
      setShowTripModal(false);
      triggerFetchTrips();
      triggerFetchKPIsAndReports();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to schedule trip");
      }
    }
  };

  // Trip Actions
  const handleDispatchTrip = async (id: string) => {
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await fetchWithAuth(`/api/trips/${id}/dispatch`, { method: "PUT" });
      setSuccessMsg("Trip dispatched successfully! Vehicle and driver are now On Trip.");
      triggerFetchTrips();
      triggerFetchKPIsAndReports();
      triggerFetchData();
      triggerFetchDrivers();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to dispatch trip");
      }
    }
  };

  const handleCancelTrip = async (id: string) => {
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await fetchWithAuth(`/api/trips/${id}/cancel`, { method: "PUT" });
      setSuccessMsg("Trip cancelled successfully. Vehicle and driver status restored.");
      triggerFetchTrips();
      triggerFetchKPIsAndReports();
      triggerFetchData();
      triggerFetchDrivers();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to cancel trip");
      }
    }
  };

  const handleCompleteTripSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    if (!showCompleteTripModal) return;
    try {
      const payload = {
        actual_distance: Number(completeForm.actual_distance),
        fuel_consumed: Number(completeForm.fuel_consumed),
        fuel_cost: Number(completeForm.fuel_cost),
        revenue: Number(completeForm.revenue)
      };
      await fetchWithAuth(`/api/trips/${showCompleteTripModal.id}/complete`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      setSuccessMsg("Trip completed! Vehicle and driver returned to Available, fuel log recorded.");
      setShowCompleteTripModal(null);
      triggerFetchTrips();
      triggerFetchKPIsAndReports();
      triggerFetchData();
      triggerFetchDrivers();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to complete trip");
      }
    }
  };

  // Maintenance Submit
  const handleMaintenanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const payload = {
        ...maintenanceForm,
        cost: Number(maintenanceForm.cost)
      };
      await fetchWithAuth("/api/maintenance", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setSuccessMsg("Vehicle sent to Maintenance. Status updated to In Shop.");
      setShowMaintenanceModal(false);
      triggerFetchMaintenance();
      triggerFetchData();
      triggerFetchKPIsAndReports();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to submit maintenance log");
      }
    }
  };

  const handleCloseMaintenanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    if (!showCloseMaintenanceModal) return;
    try {
      const payload = {
        end_date: closeMaintenanceForm.end_date,
        cost: Number(closeMaintenanceForm.cost)
      };
      await fetchWithAuth(`/api/maintenance/${showCloseMaintenanceModal.id}/close`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      setSuccessMsg("Maintenance closed! Vehicle restored to Available, expense logged.");
      setShowCloseMaintenanceModal(null);
      triggerFetchMaintenance();
      triggerFetchData();
      triggerFetchKPIsAndReports();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to close maintenance session");
      }
    }
  };

  // Fuel Logs and Expenses Submit
  const handleFuelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const payload = {
        ...fuelForm,
        liters: Number(fuelForm.liters),
        cost: Number(fuelForm.cost)
      };
      await fetchWithAuth("/api/expenses/fuel", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setSuccessMsg("Fuel log added successfully.");
      setShowFuelModal(false);
      triggerFetchFuel();
      triggerFetchKPIsAndReports();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to save fuel log");
      }
    }
  };

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const payload = {
        ...expenseForm,
        cost: Number(expenseForm.cost)
      };
      await fetchWithAuth("/api/expenses/other", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setSuccessMsg("Expense logged successfully.");
      setShowExpenseModal(false);
      triggerFetchExpenses();
      triggerFetchKPIsAndReports();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to record expense");
      }
    }
  };

  // CSV Export
  const exportToCSV = () => {
    if (!reportsData.vehicles || reportsData.vehicles.length === 0) return;
    
    const headers = [
      "Registration Number",
      "Model",
      "Type",
      "Acquisition Cost",
      "Odometer",
      "Region",
      "Total Distance (km)",
      "Total Fuel Liters",
      "Fuel Efficiency (km/L)",
      "Total Revenue ($)",
      "Total Fuel Cost ($)",
      "Total Maintenance Cost ($)",
      "Total Other Cost ($)",
      "Total Operational Cost ($)",
      "ROI (%)"
    ];

    const rows = reportsData.vehicles.map((v) => [
      v.registrationNumber,
      v.nameModel,
      v.type,
      v.acquisitionCost,
      v.odometer,
      v.region || "N/A",
      v.totalDistance,
      v.totalLiters,
      v.fuelEfficiency,
      v.totalRevenue,
      v.totalFuelCost,
      v.totalMaintenanceCost,
      v.totalOtherCost,
      v.operationalCost,
      v.roi
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `transitops_fleet_report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper check: Is Role Authorized?
  const hasRole = (allowedRoles: string[]) => {
    return user && allowedRoles.includes(user.role);
  };

  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-logo">
            <Truck size={32} />
            <span>TransitOps</span>
          </div>
          
          <h2 style={{ marginBottom: "1rem", fontSize: "1.25rem", textAlign: "center" }}>
            {isRegistering ? "Create your Operations Account" : "Sign In to TransitOps"}
          </h2>

          {authError && (
            <div className="alert-banner">
              <AlertTriangle size={18} />
              <span>{authError}</span>
            </div>
          )}

          {authSuccess && (
            <div className="alert-banner alert-success">
              <CheckCircle size={18} />
              <span>{authSuccess}</span>
            </div>
          )}

          <form onSubmit={handleAuth}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={{ position: "relative" }}>
                <Mail size={18} style={{ position: "absolute", left: "10px", top: "12px", color: "var(--text-secondary)" }} />
                <input 
                  type="email" 
                  className="form-input" 
                  style={{ paddingLeft: "36px" }}
                  placeholder="name@company.com" 
                  value={authEmail} 
                  onChange={(e) => setAuthEmail(e.target.value)} 
                  required 
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: "relative" }}>
                <Lock size={18} style={{ position: "absolute", left: "10px", top: "12px", color: "var(--text-secondary)" }} />
                <input 
                  type="password" 
                  className="form-input" 
                  style={{ paddingLeft: "36px" }}
                  placeholder="••••••••" 
                  value={authPassword} 
                  onChange={(e) => setAuthPassword(e.target.value)} 
                  required 
                />
              </div>
            </div>

            {isRegistering && (
              <div className="form-group">
                <label className="form-label">Operational Role</label>
                <div style={{ position: "relative" }}>
                  <UserCheck size={18} style={{ position: "absolute", left: "10px", top: "12px", color: "var(--text-secondary)" }} />
                  <select 
                    className="form-select" 
                    style={{ paddingLeft: "36px" }}
                    value={authRole} 
                    onChange={(e) => setAuthRole(e.target.value)}
                  >
                    <option value="Fleet Manager">Fleet Manager</option>
                    <option value="Driver">Driver</option>
                    <option value="Safety Officer">Safety Officer</option>
                    <option value="Financial Analyst">Financial Analyst</option>
                  </select>
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "1rem" }}>
              {isRegistering ? "Sign Up" : "Sign In"}
            </button>
          </form>

          <div style={{ marginTop: "1.5rem", textAlign: "center", fontSize: "0.875rem" }}>
            <span style={{ color: "var(--text-secondary)" }}>
              {isRegistering ? "Already have an account?" : "Need a workspace account?"}
            </span>{" "}
            <button 
              className="btn-secondary" 
              style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer", fontWeight: "600" }}
              onClick={() => {
                setIsRegistering(!isRegistering);
                setAuthError("");
                setAuthSuccess("");
              }}
            >
              {isRegistering ? "Sign In" : "Register"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <div className="sidebar">
        <div className="auth-logo" style={{ justifyContent: "flex-start", marginBottom: "1.5rem" }}>
          <Truck size={28} />
          <span>TransitOps</span>
        </div>

        <div className="tab-list">
          <button 
            className={`tab-btn ${activeTab === "dashboard" ? "active" : ""}`} 
            onClick={() => setActiveTab("dashboard")}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "vehicles" ? "active" : ""}`} 
            onClick={() => setActiveTab("vehicles")}
          >
            <Truck size={18} />
            <span>Vehicles</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "drivers" ? "active" : ""}`} 
            onClick={() => setActiveTab("drivers")}
          >
            <User size={18} />
            <span>Drivers</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "trips" ? "active" : ""}`} 
            onClick={() => setActiveTab("trips")}
          >
            <Navigation size={18} />
            <span>Trips</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "maintenance" ? "active" : ""}`} 
            onClick={() => setActiveTab("maintenance")}
          >
            <Wrench size={18} />
            <span>Maintenance</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "expenses" ? "active" : ""}`} 
            onClick={() => setActiveTab("expenses")}
          >
            <DollarSign size={18} />
            <span>Expenses & Fuel</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "reports" ? "active" : ""}`} 
            onClick={() => setActiveTab("reports")}
          >
            <BarChart2 size={18} />
            <span>Analytics</span>
          </button>
        </div>

        {/* User profile widget at the bottom */}
        {user && (
          <div className="user-profile-widget">
            <span className="user-email">{user.email}</span>
            <span className="user-role-badge">{user.role}</span>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout} style={{ marginTop: "0.5rem", width: "100%", gap: "0.25rem" }}>
              <LogOut size={14} />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Panel Content */}
      <div className="main-content">
        {/* Banner notifications */}
        {errorMsg && (
          <div className="alert-banner">
            <AlertTriangle size={18} />
            <span>{errorMsg}</span>
            <button className="modal-close" style={{ marginLeft: "auto", color: "inherit" }} onClick={() => setErrorMsg("")}>×</button>
          </div>
        )}

        {successMsg && (
          <div className="alert-banner alert-success">
            <CheckCircle size={18} />
            <span>{successMsg}</span>
            <button className="modal-close" style={{ marginLeft: "auto", color: "inherit" }} onClick={() => setSuccessMsg("")}>×</button>
          </div>
        )}

        {/* --- DASHBOARD TAB --- */}
        {activeTab === "dashboard" && (
          <div>
            <div className="header">
              <div>
                <h1 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Operations Dashboard</h1>
                <p className="title-desc">Overview of your smart transport assets and dispatches</p>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
              <div className="filter-item">
                <label className="form-label">Vehicle Type</label>
                <select className="form-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                  <option value="">All Types</option>
                  <option value="Truck">Truck</option>
                  <option value="Van">Van</option>
                  <option value="SUV">SUV</option>
                  <option value="Trailer">Trailer</option>
                </select>
              </div>
              <div className="filter-item">
                <label className="form-label">Status</label>
                <select className="form-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                  <option value="">All Statuses</option>
                  <option value="Available">Available</option>
                  <option value="On Trip">On Trip</option>
                  <option value="In Shop">In Shop</option>
                  <option value="Retired">Retired</option>
                </select>
              </div>
              <div className="filter-item">
                <label className="form-label">Region</label>
                <select className="form-select" value={filterRegion} onChange={(e) => setFilterRegion(e.target.value)}>
                  <option value="">All Regions</option>
                  <option value="North">North</option>
                  <option value="South">South</option>
                  <option value="East">East</option>
                  <option value="West">West</option>
                </select>
              </div>
              <button className="btn btn-secondary" onClick={() => { setFilterType(""); setFilterStatus(""); setFilterRegion(""); }}>
                Reset Filters
              </button>
            </div>

            {/* KPIs Grid */}
            <div className="card-grid">
              <div className="kpi-card">
                <div className="kpi-icon"><Truck size={24} /></div>
                <div className="kpi-details">
                  <h3>Total Vehicles</h3>
                  <div className="kpi-value">{kpis.totalVehicles}</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ color: "var(--success)" }}><CheckCircle size={24} /></div>
                <div className="kpi-details">
                  <h3>Available Vehicles</h3>
                  <div className="kpi-value">{kpis.availableVehicles}</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ color: "var(--warning)" }}><Wrench size={24} /></div>
                <div className="kpi-details">
                  <h3>In Maintenance</h3>
                  <div className="kpi-value">{kpis.vehiclesInMaintenance}</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ color: "var(--primary)" }}><Navigation size={24} /></div>
                <div className="kpi-details">
                  <h3>Active Trips</h3>
                  <div className="kpi-value">{kpis.activeTrips}</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ color: "var(--text-secondary)" }}><Navigation size={24} /></div>
                <div className="kpi-details">
                  <h3>Pending Trips</h3>
                  <div className="kpi-value">{kpis.pendingTrips}</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon"><User size={24} /></div>
                <div className="kpi-details">
                  <h3>Drivers On Duty</h3>
                  <div className="kpi-value">{kpis.driversOnDuty}</div>
                </div>
              </div>
              <div className="kpi-card" style={{ gridColumn: "span 2", animation: "pulse-glow 5s infinite" }}>
                <div className="kpi-icon" style={{ color: "var(--primary)" }}><BarChart2 size={24} /></div>
                <div className="kpi-details">
                  <h3>Fleet Utilization (%)</h3>
                  <div className="kpi-value" style={{ color: "var(--primary)" }}>{kpis.fleetUtilization}%</div>
                </div>
              </div>
            </div>

            {/* Quick Summary Report preview */}
            <div className="section-header">
              <h2 style={{ fontSize: "1.25rem", fontWeight: "600" }}>Recent Trips</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab("trips")}>View All Trips</button>
            </div>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Trip ID</th>
                    <th>Route</th>
                    <th>Vehicle</th>
                    <th>Driver</th>
                    <th>Cargo Weight</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.slice(0, 5).map((t) => (
                    <tr key={t.id}>
                      <td style={{ fontSize: "0.75rem", fontFamily: "monospace" }}>{t.id.slice(0, 8)}...</td>
                      <td>{t.source} → {t.destination}</td>
                      <td>{t.vehicle ? `${t.vehicle.name_model} (${t.vehicle.registration_number})` : "N/A"}</td>
                      <td>{t.driver ? t.driver.name : "N/A"}</td>
                      <td>{t.cargo_weight} kg</td>
                      <td>
                        <span className={`badge badge-${t.status.replace(" ", "").toLowerCase()}`}>{t.status}</span>
                      </td>
                    </tr>
                  ))}
                  {trips.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", color: "var(--text-secondary)" }}>No trips created yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- VEHICLES TAB --- */}
        {activeTab === "vehicles" && (
          <div>
            <div className="header">
              <div>
                <h1 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Vehicle Registry</h1>
                <p className="title-desc">Manage fleet assets, track mileage, and register new vehicles</p>
              </div>
              {hasRole(["Fleet Manager"]) && (
                <button className="btn btn-primary" onClick={() => {
                  setEditingVehicle(null);
                  setVehicleForm({
                    registration_number: "",
                    name_model: "",
                    type: "Truck",
                    max_load_capacity: "",
                    odometer: "0",
                    acquisition_cost: "",
                    status: "Available",
                    region: ""
                  });
                  setShowVehicleModal(true);
                }}>
                  <Plus size={18} />
                  <span>Register Vehicle</span>
                </button>
              )}
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Registration No</th>
                    <th>Model Name</th>
                    <th>Type</th>
                    <th>Max Load Capacity</th>
                    <th>Odometer (km)</th>
                    <th>Acquisition Cost</th>
                    <th>Region</th>
                    <th>Status</th>
                    {hasRole(["Fleet Manager"]) && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {vehicles.map((v) => (
                    <tr key={v.id}>
                      <td style={{ fontWeight: 600 }}>{v.registration_number}</td>
                      <td>{v.name_model}</td>
                      <td>{v.type}</td>
                      <td>{v.max_load_capacity} kg</td>
                      <td>{v.odometer} km</td>
                      <td>${v.acquisition_cost}</td>
                      <td>{v.region || "N/A"}</td>
                      <td>
                        <span className={`badge badge-${v.status.replace(" ", "").toLowerCase()}`}>{v.status}</span>
                      </td>
                      {hasRole(["Fleet Manager"]) && (
                        <td>
                          <button className="btn btn-secondary btn-sm" onClick={() => {
                            setEditingVehicle(v);
                            setVehicleForm({
                              registration_number: v.registration_number,
                              name_model: v.name_model,
                              type: v.type,
                              max_load_capacity: v.max_load_capacity.toString(),
                              odometer: v.odometer.toString(),
                              acquisition_cost: v.acquisition_cost.toString(),
                              status: v.status,
                              region: v.region || ""
                            });
                            setShowVehicleModal(true);
                          }}>
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {vehicles.length === 0 && (
                    <tr>
                      <td colSpan={hasRole(["Fleet Manager"]) ? 9 : 8} style={{ textAlign: "center", color: "var(--text-secondary)" }}>
                        No vehicles registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- DRIVERS TAB --- */}
        {activeTab === "drivers" && (
          <div>
            <div className="header">
              <div>
                <h1 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Driver Management</h1>
                <p className="title-desc">Track operator compliance, licenses, and safety scores</p>
              </div>
              {hasRole(["Fleet Manager", "Safety Officer"]) && (
                <button className="btn btn-primary" onClick={() => {
                  setEditingDriver(null);
                  setDriverForm({
                    name: "",
                    license_number: "",
                    license_category: "Class A",
                    license_expiry_date: "",
                    contact_number: "",
                    safety_score: "100",
                    status: "Available"
                  });
                  setShowDriverModal(true);
                }}>
                  <Plus size={18} />
                  <span>Register Driver</span>
                </button>
              )}
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Driver Name</th>
                    <th>License Number</th>
                    <th>Category</th>
                    <th>Expiry Date</th>
                    <th>Contact</th>
                    <th>Safety Score</th>
                    <th>Status</th>
                    {hasRole(["Fleet Manager", "Safety Officer"]) && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {drivers.map((d) => {
                    const expiry = new Date(d.license_expiry_date);
                    const today = new Date();
                    today.setHours(0,0,0,0);
                    const isExpired = expiry < today;

                    return (
                      <tr key={d.id}>
                        <td style={{ fontWeight: 600 }}>{d.name}</td>
                        <td>{d.license_number}</td>
                        <td>{d.license_category}</td>
                        <td style={{ color: isExpired ? "var(--danger)" : "inherit" }}>
                          {d.license_expiry_date}{" "}
                          {isExpired && <span style={{ fontSize: "0.75rem", fontWeight: "bold" }}>(EXPIRED)</span>}
                        </td>
                        <td>{d.contact_number}</td>
                        <td>
                          <span style={{ 
                            fontWeight: "bold", 
                            color: d.safety_score >= 85 ? "var(--success)" : d.safety_score >= 70 ? "var(--warning)" : "var(--danger)"
                          }}>
                            {d.safety_score}/100
                          </span>
                        </td>
                        <td>
                          <span className={`badge badge-${d.status.replace(" ", "").toLowerCase()}`}>{d.status}</span>
                        </td>
                        {hasRole(["Fleet Manager", "Safety Officer"]) && (
                          <td>
                            <button className="btn btn-secondary btn-sm" onClick={() => {
                              setEditingDriver(d);
                              setDriverForm({
                                name: d.name,
                                license_number: d.license_number,
                                license_category: d.license_category,
                                license_expiry_date: d.license_expiry_date,
                                contact_number: d.contact_number,
                                safety_score: d.safety_score.toString(),
                                status: d.status
                              });
                              setShowDriverModal(true);
                            }}>
                              Edit
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {drivers.length === 0 && (
                    <tr>
                      <td colSpan={hasRole(["Fleet Manager", "Safety Officer"]) ? 8 : 7} style={{ textAlign: "center", color: "var(--text-secondary)" }}>
                        No drivers registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- TRIPS TAB --- */}
        {activeTab === "trips" && (
          <div>
            <div className="header">
              <div>
                <h1 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Trip Dispatch & Management</h1>
                <p className="title-desc">Create dispatches, track active deliveries, and log trip completion data</p>
              </div>
              {hasRole(["Fleet Manager", "Driver"]) && (
                <button className="btn btn-primary" onClick={() => {
                  setTripForm({
                    source: "",
                    destination: "",
                    vehicle_id: vehicles.find(v => v.status === "Available")?.id || "",
                    driver_id: drivers.find(d => d.status === "Available")?.id || "",
                    cargo_weight: "",
                    planned_distance: "",
                    revenue: "0"
                  });
                  setShowTripModal(true);
                }}>
                  <Plus size={18} />
                  <span>Create Trip Draft</span>
                </button>
              )}
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Trip ID</th>
                    <th>Route (From → To)</th>
                    <th>Vehicle Assg.</th>
                    <th>Driver Assigned</th>
                    <th>Weight / Dist.</th>
                    <th>Finances</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map((t) => {
                    const isDraft = t.status === "Draft";
                    const isDispatched = t.status === "Dispatched";
                    const isCompleted = t.status === "Completed";

                    return (
                      <tr key={t.id}>
                        <td style={{ fontSize: "0.75rem", fontFamily: "monospace" }}>{t.id.slice(0, 8)}...</td>
                        <td style={{ fontWeight: 500 }}>{t.source} → {t.destination}</td>
                        <td>
                          {t.vehicle ? (
                            <div>
                              <div style={{ fontWeight: 600 }}>{t.vehicle.registration_number}</div>
                              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{t.vehicle.name_model}</div>
                            </div>
                          ) : "Unassigned"}
                        </td>
                        <td>
                          {t.driver ? (
                            <div>
                              <div style={{ fontWeight: 600 }}>{t.driver.name}</div>
                              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{t.driver.license_category}</div>
                            </div>
                          ) : "Unassigned"}
                        </td>
                        <td>
                          <div>{t.cargo_weight} kg</div>
                          <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                            {isCompleted ? `Actual: ${t.actual_distance} km` : `Planned: ${t.planned_distance} km`}
                          </div>
                        </td>
                        <td>
                          <div>Rev: ${t.revenue || 0}</div>
                          {isCompleted && (
                            <div style={{ fontSize: "0.75rem", color: "var(--success)" }}>
                              Fuel log created
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`badge badge-${t.status.replace(" ", "").toLowerCase()}`}>{t.status}</span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "0.5rem" }}>
                            {isDraft && hasRole(["Fleet Manager", "Driver"]) && (
                              <button className="btn btn-success btn-sm" onClick={() => handleDispatchTrip(t.id)}>
                                Dispatch
                              </button>
                            )}
                            {isDispatched && hasRole(["Fleet Manager", "Driver"]) && (
                              <>
                                <button className="btn btn-primary btn-sm" onClick={() => {
                                  setShowCompleteTripModal(t);
                                  setCompleteForm({
                                    actual_distance: t.planned_distance.toString(),
                                    fuel_consumed: "",
                                    fuel_cost: "",
                                    revenue: t.revenue.toString()
                                  });
                                }}>
                                  Complete
                                </button>
                                <button className="btn btn-danger btn-sm" onClick={() => handleCancelTrip(t.id)}>
                                  Cancel
                                </button>
                              </>
                            )}
                            {!isDraft && !isDispatched && (
                              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>No actions available</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {trips.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: "center", color: "var(--text-secondary)" }}>No trips created yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- MAINTENANCE TAB --- */}
        {activeTab === "maintenance" && (
          <div>
            <div className="header">
              <div>
                <h1 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Maintenance Log</h1>
                <p className="title-desc">Manage shop logs, service records, and put vehicles In Shop</p>
              </div>
              {hasRole(["Fleet Manager"]) && (
                <button className="btn btn-primary" onClick={() => {
                  setMaintenanceForm({
                    vehicle_id: vehicles.find(v => v.status === "Available")?.id || "",
                    description: "",
                    cost: "0",
                    start_date: new Date().toISOString().split("T")[0] || ""
                  });
                  setShowMaintenanceModal(true);
                }}>
                  <Plus size={18} />
                  <span>Log Maintenance</span>
                </button>
              )}
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>Service Description</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Cost logged</th>
                    <th>Status</th>
                    {hasRole(["Fleet Manager"]) && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {maintenanceLogs.map((m) => {
                    const isOpen = m.status === "Open";
                    return (
                      <tr key={m.id}>
                        <td style={{ fontWeight: 600 }}>
                          {m.vehicle ? `${m.vehicle.name_model} (${m.vehicle.registration_number})` : "N/A"}
                        </td>
                        <td>{m.description}</td>
                        <td>{m.start_date}</td>
                        <td>{m.end_date || "—"}</td>
                        <td>${m.cost}</td>
                        <td>
                          <span className={`badge badge-${m.status === "Open" ? "inshop" : "available"}`}>{m.status}</span>
                        </td>
                        {hasRole(["Fleet Manager"]) && (
                          <td>
                            {isOpen ? (
                              <button className="btn btn-primary btn-sm" onClick={() => {
                                setShowCloseMaintenanceModal(m);
                                setCloseMaintenanceForm({
                                  end_date: new Date().toISOString().split("T")[0] || "",
                                  cost: m.cost.toString()
                                });
                              }}>
                                Close Log
                              </button>
                            ) : (
                              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Closed</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {maintenanceLogs.length === 0 && (
                    <tr>
                      <td colSpan={hasRole(["Fleet Manager"]) ? 7 : 6} style={{ textAlign: "center", color: "var(--text-secondary)" }}>
                        No maintenance events logged yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- EXPENSES TAB --- */}
        {activeTab === "expenses" && (
          <div>
            <div className="header">
              <div>
                <h1 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Fuel Logs & General Expenses</h1>
                <p className="title-desc">Monitor operational costs including toll logs, maintenance bills, and diesel fillups</p>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button className="btn btn-primary" onClick={() => {
                  setFuelForm({
                    vehicle_id: vehicles[0]?.id || "",
                    trip_id: "",
                    liters: "",
                    cost: "",
                    date: new Date().toISOString().split("T")[0] || ""
                  });
                  setShowFuelModal(true);
                }}>
                  <Fuel size={18} />
                  <span>Log Fuel</span>
                </button>
                <button className="btn btn-secondary" onClick={() => {
                  setExpenseForm({
                    vehicle_id: vehicles[0]?.id || "",
                    trip_id: "",
                    type: "Toll",
                    cost: "",
                    date: new Date().toISOString().split("T")[0] || "",
                    description: ""
                  });
                  setShowExpenseModal(true);
                }}>
                  <DollarSign size={18} />
                  <span>Log Expense</span>
                </button>
              </div>
            </div>

            <div className="grid-cols-2">
              {/* Fuel Logs Column */}
              <div className="list-card">
                <h3>Fuel Purchase Logs</h3>
                <div style={{ maxHeight: "400px", overflowY: "auto" }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Vehicle</th>
                        <th>Liters</th>
                        <th>Total Cost</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fuelLogs.map((f) => (
                        <tr key={f.id}>
                          <td>{f.vehicle?.registration_number || "N/A"}</td>
                          <td>{f.liters} L</td>
                          <td style={{ fontWeight: "bold" }}>${f.cost}</td>
                          <td>{f.date}</td>
                        </tr>
                      ))}
                      {fuelLogs.length === 0 && (
                        <tr>
                          <td colSpan={4} style={{ textAlign: "center", color: "var(--text-secondary)", padding: "1.5rem" }}>
                            No fuel logs recorded.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Other Expenses Column */}
              <div className="list-card">
                <h3>Other Operational Expenses</h3>
                <div style={{ maxHeight: "400px", overflowY: "auto" }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Vehicle</th>
                        <th>Expense Type</th>
                        <th>Total Cost</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map((e) => (
                        <tr key={e.id}>
                          <td>{e.vehicle?.registration_number || "N/A"}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{e.type}</div>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{e.description || "—"}</div>
                          </td>
                          <td style={{ fontWeight: "bold", color: "var(--danger)" }}>${e.cost}</td>
                          <td>{e.date}</td>
                        </tr>
                      ))}
                      {expenses.length === 0 && (
                        <tr>
                          <td colSpan={4} style={{ textAlign: "center", color: "var(--text-secondary)", padding: "1.5rem" }}>
                            No operational expenses logged.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- ANALYTICS / REPORTS TAB --- */}
        {activeTab === "reports" && (
          <div>
            <div className="header">
              <div>
                <h1 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Reports & Fleet ROI Analytics</h1>
                <p className="title-desc">Detailed financial report card, operational efficiency metrics, and vehicle return on investment (ROI)</p>
              </div>
              <button className="btn btn-primary" onClick={exportToCSV}>
                <Download size={18} />
                <span>Export CSV Report</span>
              </button>
            </div>

            {/* Financial Summary Cards */}
            <div className="card-grid" style={{ marginBottom: "2rem" }}>
              <div className="kpi-card" style={{ borderLeft: "4px solid var(--success)" }}>
                <div className="kpi-icon" style={{ color: "var(--success)" }}><DollarSign size={24} /></div>
                <div className="kpi-details">
                  <h3>Total Gross Revenue</h3>
                  <div className="kpi-value">${reportsData.summary?.totalRevenue.toFixed(2)}</div>
                </div>
              </div>
              <div className="kpi-card" style={{ borderLeft: "4px solid var(--danger)" }}>
                <div className="kpi-icon" style={{ color: "var(--danger)" }}><DollarSign size={24} /></div>
                <div className="kpi-details">
                  <h3>Total Operational Cost</h3>
                  <div className="kpi-value">${reportsData.summary?.totalOperationalCost.toFixed(2)}</div>
                </div>
              </div>
              <div className="kpi-card" style={{ borderLeft: "4px solid var(--primary)" }}>
                <div className="kpi-icon" style={{ color: "var(--primary)" }}><BarChart2 size={24} /></div>
                <div className="kpi-details">
                  <h3>Average Fleet ROI (%)</h3>
                  <div className="kpi-value">{reportsData.summary?.averageRoi.toFixed(2)}%</div>
                </div>
              </div>
              <div className="kpi-card" style={{ borderLeft: "4px solid var(--text-secondary)" }}>
                <div className="kpi-icon"><Navigation size={24} /></div>
                <div className="kpi-details">
                  <h3>Total Fleet Distance</h3>
                  <div className="kpi-value">{reportsData.summary?.totalDistance.toFixed(1)} km</div>
                </div>
              </div>
            </div>

            {/* Detailed table per vehicle */}
            <h2 style={{ fontSize: "1.25rem", fontWeight: "600", marginBottom: "1rem" }}>Vehicle Performance Report Card</h2>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Registration No</th>
                    <th>Model</th>
                    <th>Type</th>
                    <th>Total Distance</th>
                    <th>Fuel Liters</th>
                    <th>Efficiency (km/L)</th>
                    <th>Revenue</th>
                    <th>Op. Costs (Fuel + Maint.)</th>
                    <th>Acquisition Cost</th>
                    <th>ROI (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {reportsData.vehicles?.map((rv: VehicleReport) => (
                    <tr key={rv.vehicleId}>
                      <td style={{ fontWeight: 600 }}>{rv.registrationNumber}</td>
                      <td>{rv.nameModel}</td>
                      <td>{rv.type}</td>
                      <td>{rv.totalDistance} km</td>
                      <td>{rv.totalLiters} L</td>
                      <td>{rv.fuelEfficiency} km/L</td>
                      <td style={{ color: "var(--success)" }}>${rv.totalRevenue.toFixed(2)}</td>
                      <td style={{ color: "var(--danger)" }}>${rv.operationalCost.toFixed(2)}</td>
                      <td>${rv.acquisitionCost}</td>
                      <td>
                        <span style={{ 
                          fontWeight: "bold",
                          color: rv.roi > 0 ? "var(--success)" : rv.roi < 0 ? "var(--danger)" : "inherit"
                        }}>
                          {rv.roi}%
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(!reportsData.vehicles || reportsData.vehicles.length === 0) && (
                    <tr>
                      <td colSpan={10} style={{ textAlign: "center", color: "var(--text-secondary)" }}>No reports data generated.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* --- ALL MODALS & DIALOGS --- */}

      {/* 1. Register/Edit Vehicle Modal */}
      {showVehicleModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingVehicle ? "Update Vehicle Details" : "Register New Fleet Vehicle"}</h2>
              <button className="modal-close" onClick={() => setShowVehicleModal(false)}>×</button>
            </div>
            <form onSubmit={handleVehicleSubmit}>
              <div className="form-group">
                <label className="form-label">Registration Number (Unique)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={vehicleForm.registration_number}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, registration_number: e.target.value })}
                  placeholder="e.g. VAN-05"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle Make / Model</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={vehicleForm.name_model}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, name_model: e.target.value })}
                  placeholder="e.g. Ford Transit Van"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle Type</label>
                <select 
                  className="form-select"
                  value={vehicleForm.type}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, type: e.target.value })}
                >
                  <option value="Truck">Truck</option>
                  <option value="Van">Van</option>
                  <option value="SUV">SUV</option>
                  <option value="Trailer">Trailer</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Maximum Load Capacity (kg)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={vehicleForm.max_load_capacity}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, max_load_capacity: e.target.value })}
                  placeholder="e.g. 500"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Odometer Reading (km)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={vehicleForm.odometer}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, odometer: e.target.value })}
                  placeholder="0"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Acquisition Cost ($)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={vehicleForm.acquisition_cost}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, acquisition_cost: e.target.value })}
                  placeholder="e.g. 25000"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Operation Region</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={vehicleForm.region}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, region: e.target.value })}
                  placeholder="e.g. West"
                />
              </div>
              {editingVehicle && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-select"
                    value={vehicleForm.status}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, status: e.target.value })}
                  >
                    <option value="Available">Available</option>
                    <option value="On Trip">On Trip</option>
                    <option value="In Shop">In Shop</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>
              )}
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Vehicle</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowVehicleModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Register/Edit Driver Modal */}
      {showDriverModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingDriver ? "Update Driver Record" : "Register Fleet Driver"}</h2>
              <button className="modal-close" onClick={() => setShowDriverModal(false)}>×</button>
            </div>
            <form onSubmit={handleDriverSubmit}>
              <div className="form-group">
                <label className="form-label">Driver Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={driverForm.name}
                  onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })}
                  placeholder="e.g. Alex"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">License Number</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={driverForm.license_number}
                  onChange={(e) => setDriverForm({ ...driverForm, license_number: e.target.value })}
                  placeholder="e.g. DL-129847192"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">License Category</label>
                <select 
                  className="form-select"
                  value={driverForm.license_category}
                  onChange={(e) => setDriverForm({ ...driverForm, license_category: e.target.value })}
                >
                  <option value="Class A">Class A (Heavy Commercial)</option>
                  <option value="Class B">Class B (Commercial Passenger)</option>
                  <option value="Class C">Class C (Regular Vehicle)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">License Expiry Date</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={driverForm.license_expiry_date}
                  onChange={(e) => setDriverForm({ ...driverForm, license_expiry_date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Number</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={driverForm.contact_number}
                  onChange={(e) => setDriverForm({ ...driverForm, contact_number: e.target.value })}
                  placeholder="e.g. +1 555 0199"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Safety score (0 - 100)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={driverForm.safety_score}
                  onChange={(e) => setDriverForm({ ...driverForm, safety_score: e.target.value })}
                  placeholder="100"
                  min="0"
                  max="100"
                  required
                />
              </div>
              {editingDriver && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-select"
                    value={driverForm.status}
                    onChange={(e) => setDriverForm({ ...driverForm, status: e.target.value })}
                  >
                    <option value="Available">Available</option>
                    <option value="On Trip">On Trip</option>
                    <option value="Off Duty">Off Duty</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              )}
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Driver</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowDriverModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Create Trip Draft Modal */}
      {showTripModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Schedule Trip Draft</h2>
              <button className="modal-close" onClick={() => setShowTripModal(false)}>×</button>
            </div>
            <form onSubmit={handleTripSubmit}>
              <div className="form-group">
                <label className="form-label">Source Address</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={tripForm.source}
                  onChange={(e) => setTripForm({ ...tripForm, source: e.target.value })}
                  placeholder="e.g. Warehouse A"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Destination Address</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={tripForm.destination}
                  onChange={(e) => setTripForm({ ...tripForm, destination: e.target.value })}
                  placeholder="e.g. Retail Store B"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Select Vehicle (Only Non-Retired & Not In-Shop)</label>
                <select 
                  className="form-select"
                  value={tripForm.vehicle_id}
                  onChange={(e) => setTripForm({ ...tripForm, vehicle_id: e.target.value })}
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {vehicles.filter(v => v.status !== "Retired" && v.status !== "In Shop").map(v => (
                    <option key={v.id} value={v.id}>
                      {v.registration_number} - {v.name_model} (Max: {v.max_load_capacity}kg, Status: {v.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Select Driver (Only Non-Suspended & Valid License)</label>
                <select 
                  className="form-select"
                  value={tripForm.driver_id}
                  onChange={(e) => setTripForm({ ...tripForm, driver_id: e.target.value })}
                  required
                >
                  <option value="">-- Choose Driver --</option>
                  {drivers.filter(d => d.status !== "Suspended").map(d => {
                    const expiry = new Date(d.license_expiry_date);
                    const isExpired = expiry < new Date();
                    return (
                      <option key={d.id} value={d.id} disabled={isExpired}>
                        {d.name} (License Category: {d.license_category}, Status: {d.status}) {isExpired ? "[EXPIRED LICENSE]" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Cargo Weight (kg)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={tripForm.cargo_weight}
                  onChange={(e) => setTripForm({ ...tripForm, cargo_weight: e.target.value })}
                  placeholder="e.g. 450"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Planned Distance (km)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={tripForm.planned_distance}
                  onChange={(e) => setTripForm({ ...tripForm, planned_distance: e.target.value })}
                  placeholder="e.g. 120"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Planned Trip Revenue ($)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={tripForm.revenue}
                  onChange={(e) => setTripForm({ ...tripForm, revenue: e.target.value })}
                  placeholder="e.g. 1500"
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Draft Trip</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowTripModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Complete Trip Modal */}
      {showCompleteTripModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Complete Dispatched Trip</h2>
              <button className="modal-close" onClick={() => setShowCompleteTripModal(null)}>×</button>
            </div>
            <form onSubmit={handleCompleteTripSubmit}>
              <div style={{ marginBottom: "1rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                Completing trip from <strong>{showCompleteTripModal.source}</strong> to <strong>{showCompleteTripModal.destination}</strong>.
              </div>
              <div className="form-group">
                <label className="form-label">Actual Distance Travelled (km)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={completeForm.actual_distance}
                  onChange={(e) => setCompleteForm({ ...completeForm, actual_distance: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Fuel Consumed (Liters)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={completeForm.fuel_consumed}
                  onChange={(e) => setCompleteForm({ ...completeForm, fuel_consumed: e.target.value })}
                  placeholder="e.g. 15"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Fuel Total Cost ($)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={completeForm.fuel_cost}
                  onChange={(e) => setCompleteForm({ ...completeForm, fuel_cost: e.target.value })}
                  placeholder="e.g. 35"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Final Trip Revenue Generated ($)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={completeForm.revenue}
                  onChange={(e) => setCompleteForm({ ...completeForm, revenue: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Complete Trip & Log Fuel</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCompleteTripModal(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Open Maintenance Modal */}
      {showMaintenanceModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Send Vehicle to Shop</h2>
              <button className="modal-close" onClick={() => setShowMaintenanceModal(false)}>×</button>
            </div>
            <form onSubmit={handleMaintenanceSubmit}>
              <div className="form-group">
                <label className="form-label">Select Vehicle</label>
                <select 
                  className="form-select"
                  value={maintenanceForm.vehicle_id}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, vehicle_id: e.target.value })}
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {vehicles.filter(v => v.status !== "On Trip" && v.status !== "Retired").map(v => (
                    <option key={v.id} value={v.id}>
                      {v.registration_number} - {v.name_model} (Status: {v.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Service Description</label>
                <textarea 
                  className="form-input" 
                  rows={3}
                  value={maintenanceForm.description}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, description: e.target.value })}
                  placeholder="e.g. Engine oil replacement and brake checks"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Cost ($)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={maintenanceForm.cost}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, cost: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={maintenanceForm.start_date}
                  onChange={(e) => setMaintenanceForm({ ...maintenanceForm, start_date: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Send to Shop</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowMaintenanceModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Close Maintenance Modal */}
      {showCloseMaintenanceModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Close Service Record</h2>
              <button className="modal-close" onClick={() => setShowCloseMaintenanceModal(null)}>×</button>
            </div>
            <form onSubmit={handleCloseMaintenanceSubmit}>
              <div style={{ marginBottom: "1rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                Closing maintenance event for vehicle <strong>{showCloseMaintenanceModal.vehicle?.registration_number}</strong>.
              </div>
              <div className="form-group">
                <label className="form-label">Actual Maintenance End Date</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={closeMaintenanceForm.end_date}
                  onChange={(e) => setCloseMaintenanceForm({ ...closeMaintenanceForm, end_date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Final Service Cost ($)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={closeMaintenanceForm.cost}
                  onChange={(e) => setCloseMaintenanceForm({ ...closeMaintenanceForm, cost: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Close Maintenance Log</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCloseMaintenanceModal(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Log Fuel Purchase Modal */}
      {showFuelModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Log Fuel Purchase</h2>
              <button className="modal-close" onClick={() => setShowFuelModal(false)}>×</button>
            </div>
            <form onSubmit={handleFuelSubmit}>
              <div className="form-group">
                <label className="form-label">Select Vehicle</label>
                <select 
                  className="form-select"
                  value={fuelForm.vehicle_id}
                  onChange={(e) => setFuelForm({ ...fuelForm, vehicle_id: e.target.value })}
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.registration_number} - {v.name_model}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Fuel Purchased (Liters)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={fuelForm.liters}
                  onChange={(e) => setFuelForm({ ...fuelForm, liters: e.target.value })}
                  placeholder="e.g. 50"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Total Cost ($)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={fuelForm.cost}
                  onChange={(e) => setFuelForm({ ...fuelForm, cost: e.target.value })}
                  placeholder="e.g. 110"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Purchase Date</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={fuelForm.date}
                  onChange={(e) => setFuelForm({ ...fuelForm, date: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Log</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowFuelModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. Log General Expense Modal */}
      {showExpenseModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Log Operational Expense</h2>
              <button className="modal-close" onClick={() => setShowExpenseModal(false)}>×</button>
            </div>
            <form onSubmit={handleExpenseSubmit}>
              <div className="form-group">
                <label className="form-label">Select Vehicle</label>
                <select 
                  className="form-select"
                  value={expenseForm.vehicle_id}
                  onChange={(e) => setExpenseForm({ ...expenseForm, vehicle_id: e.target.value })}
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.registration_number} - {v.name_model}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Expense Type</label>
                <select 
                  className="form-select"
                  value={expenseForm.type}
                  onChange={(e) => setExpenseForm({ ...expenseForm, type: e.target.value })}
                  required
                >
                  <option value="Toll">Toll / Highway fee</option>
                  <option value="Maintenance">Maintenance bill</option>
                  <option value="Insurance">Asset Insurance</option>
                  <option value="Permit">Road Permit</option>
                  <option value="Other">Other Miscellaneous</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Total Cost ($)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={expenseForm.cost}
                  onChange={(e) => setExpenseForm({ ...expenseForm, cost: e.target.value })}
                  placeholder="e.g. 15"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Expense Date</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={expenseForm.date}
                  onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                  placeholder="e.g. State highway 5 toll fee"
                />
              </div>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Expense</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowExpenseModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
