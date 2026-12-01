
import { useCallback, useState } from "react";
import { apiFetch } from "../utils/api";

const API_URL = "http://localhost:5001/api";

export function useDashboard() {
  const [customers, setCustomers] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [orders, setOrders] = useState([]);

  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // FETCH DASHBOARD DATA FROM MONGODB
  const refreshDashboardData = useCallback(async () => {
    try {
      setDashboardError("");

      const [
        customerResponse,
        measurementResponse,
        orderResponse,
      ] = await Promise.all([
        apiFetch(`${API_URL}/customers`),
        apiFetch(`${API_URL}/measurements`),
        apiFetch(`${API_URL}/orders`),
      ]);

      const [
        customerResult,
        measurementResult,
        orderResult,
      ] = await Promise.all([
        customerResponse.json(),
        measurementResponse.json(),
        orderResponse.json(),
      ]);

      if (
        !customerResponse.ok ||
        !measurementResponse.ok ||
        !orderResponse.ok ||
        !customerResult.success ||
        !measurementResult.success ||
        !orderResult.success
      ) {
        throw new Error("Unable to load dashboard data.");
      }

      setCustomers(customerResult.data || []);
      setMeasurements(measurementResult.data || []);
      setOrders(orderResult.data || []);
      setLastUpdated(new Date());
    } catch (error) {
      setDashboardError(error.message || "Something went wrong.");
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  // RESET DASHBOARD DATA ON LOGOUT
  const resetDashboard = useCallback(() => {
    setCustomers([]);
    setMeasurements([]);
    setOrders([]);
    setDashboardError("");
    setLastUpdated(null);
    setDashboardLoading(false);
  }, []);

  return {
    customers,
    measurements,
    orders,
    dashboardLoading,
    dashboardError,
    lastUpdated,
    setDashboardLoading,
    setDashboardError,
    refreshDashboardData,
    resetDashboard,
  };
}
