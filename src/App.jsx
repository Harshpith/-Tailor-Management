
import CustomerManagement from "./components/CustomerManagement";
import Login from "./components/Login";
import Measurements from "./components/Measurements";
import Verification from "./components/Verification";
import Orders from "./components/Orders";
import { calculateCustomerRetention } from "./utils/dashboardAnalytics";
import StaffManagement from "./components/StaffManagement"; 
import ActivityLogs from "./components/ActivityLogs";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Ruler,
  ClipboardCheck,
  ShoppingBag,
  Settings,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  Scissors,
  Menu,
  X,
  CalendarDays,
  ChevronDown,
  Clock,
  Activity , 
  CheckCircle2,
  CircleAlert,
  IndianRupee,
  LogOut,
  ArrowDownRight,

} from "lucide-react";
import { apiFetch, TOKEN_KEY } from "./utils/api";

import "./App.css";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Customers", icon: Users },
  { name: "Measurements", icon: Ruler },
  { name: "Verification", icon: ClipboardCheck },
  { name: "Orders", icon: ShoppingBag },
  { name: "Staff Management", icon: Users },
  { name: "Activity Logs", icon: Activity },
];

const API_URL = "http://localhost:5001/api";

function getDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDefaultReportRange() {
  const endDate = new Date();
  const startDate = new Date(
    endDate.getFullYear(),
    endDate.getMonth() - 5,
    1
  );

  return {
    startDate: getDateInputValue(startDate),
    endDate: getDateInputValue(endDate),
  };
}

function formatINR(amount) {
  return Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [openCustomerForm, setOpenCustomerForm] = useState(false);
  const [openOrderForm, setOpenOrderForm] = useState(false);
  const [search, setSearch] = useState("");

  const [customers, setCustomers] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [orders, setOrders] = useState([]);

  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [mobileMenu, setMobileMenu] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [newestFirst, setNewestFirst] = useState(true);
  const [analyticsPeriod, setAnalyticsPeriod] = useState("7d");
  const [reportDateRange, setReportDateRange] = useState(
    () => getDefaultReportRange()
  );
  const [appliedReportDateRange, setAppliedReportDateRange] = useState(
    () => getDefaultReportRange()
  );
  const [reportRangeError, setReportRangeError] = useState("");

  const handleCustomerAddFormOpened = useCallback(() => {
    setOpenCustomerForm(false);
  }, []);

  const handleOrderAddFormOpened = useCallback(() => {
    setOpenOrderForm(false);
  }, []);

  function handleApplyReportRange() {
    const start = new Date(
      `${reportDateRange.startDate}T00:00:00`
    );
    const end = new Date(
      `${reportDateRange.endDate}T23:59:59.999`
    );

    if (
      !reportDateRange.startDate ||
      !reportDateRange.endDate ||
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start > end
    ) {
      setReportRangeError(
        "Please choose a valid date range. The start date must be on or before the end date."
      );
      return;
    }

    setAppliedReportDateRange({ ...reportDateRange });
    setReportRangeError("");
  }

  function handleResetReportRange() {
    const defaultRange = getDefaultReportRange();

    setReportDateRange(defaultRange);
    setAppliedReportDateRange(defaultRange);
    setReportRangeError("");
  }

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

  // RESTORE AND VERIFY THE SAVED LOGIN SESSION
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await apiFetch(`${API_URL}/auth/me`);
        const result = await response.json();

        if (response.ok && result.success && result.user) {
          setUser(result.user);
        } else {
          localStorage.removeItem(TOKEN_KEY);
        }
      } catch {
        localStorage.removeItem(TOKEN_KEY);
      } finally {
        setAuthLoading(false);
      }
    };

    verifySession();
  }, []);

  function handleLogin(result) {
    localStorage.setItem(TOKEN_KEY, result.token);
    setUser(result.user);
    setDashboardLoading(true);
    setDashboardError("");
    setActivePage("Overview");
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setCustomers([]);
    setMeasurements([]);
    setOrders([]);
    setDashboardError("");
    setLastUpdated(null);
    setActivePage("Overview");
    setMobileMenu(false);
    setNotificationOpen(false);
    setDashboardLoading(false);
  }

  // LOAD DASHBOARD DATA ONLY AFTER A VALID LOGIN
  useEffect(() => {
    if (!user) return undefined;

    const timer = setTimeout(() => {
      refreshDashboardData();
    }, 0);

    return () => clearTimeout(timer);
  }, [refreshDashboardData, user]);

  // CUSTOMER SEARCH AND SORTING

  const filteredCustomers = customers
    .filter((customer) => {
      const value = search.toLowerCase();

      return (
        (customer.name || "").toLowerCase().includes(value) ||
        (customer.phone || "").includes(value) ||
        (customer._id || "").toLowerCase().includes(value)
      );
    })
    .sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();

      return newestFirst ? dateB - dateA : dateA - dateB;
    });

  // NAVIGATION

  function handleNavigation(page) {
    refreshDashboardData();
    setActivePage(page);
    setMobileMenu(false);
  }

  // DASHBOARD STATISTICS

  const totalCustomers = customers.length;

  const approvedMeasurements = measurements.filter(
    (record) => record.status === "Approved"
  ).length;

  const pendingMeasurements = measurements.filter(
    (record) => record.status === "Pending"
  ).length;

  const totalOrderValue = orders.reduce(
    (sum, order) =>
      sum + Number(order.price || 0) * Number(order.quantity || 0),
    0
  );

  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const inProgressOrders = orders.filter(
    (order) => order.status === "In Progress"
  ).length;

  const readyOrders = orders.filter(
    (order) => order.status === "Ready"
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "Delivered"
  ).length;

  const deliveredPercentage =
    totalOrders > 0 ? (deliveredOrders / totalOrders) * 100 : 0;

  const activePercentage =
    totalOrders > 0
      ? ((inProgressOrders + readyOrders) / totalOrders) * 100
      : 0;

  const pendingPercentage =
    totalOrders > 0 ? (pendingOrders / totalOrders) * 100 : 0;

  // ORDER VALUE ANALYTICS

  const analyticsConfig = {
    "7d": { count: 7, type: "day" },
    "30d": { count: 30, type: "day" },
    "12m": { count: 12, type: "month" },
  };

  const selectedAnalytics = analyticsConfig[analyticsPeriod];

  const weeklyRevenue = Array.from(
    { length: selectedAnalytics.count },
    (_, index) => {
      const date = new Date();

      if (selectedAnalytics.type === "day") {
        date.setHours(12, 0, 0, 0);
        date.setDate(
          date.getDate() - (selectedAnalytics.count - 1 - index)
        );
      } else {
        date.setDate(1);
        date.setHours(12, 0, 0, 0);
        date.setMonth(
          date.getMonth() - (selectedAnalytics.count - 1 - index)
        );
      }

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      const dateKey =
        selectedAnalytics.type === "day"
          ? `${year}-${month}-${day}`
          : `${year}-${month}`;

      const amount = orders
        .filter((order) => {
          if (!order.orderDate) return false;

          const orderDateKey = String(order.orderDate).slice(
            0,
            selectedAnalytics.type === "day" ? 10 : 7
          );

          return orderDateKey === dateKey;
        })
        .reduce(
          (sum, order) =>
            sum +
            Number(order.price || 0) *
              Number(order.quantity || 1),
          0
        );

      return {
        day:
          selectedAnalytics.type === "day"
            ? date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
              })
            : date.toLocaleDateString("en-IN", {
                month: "short",
                year: "2-digit",
              }),
        amount,
      };
    }
  );

  const maxRevenue = Math.max(
    ...weeklyRevenue.map((item) => item.amount),
    1
  );

  const selectedPeriodTotal = weeklyRevenue.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  // SVG CHART COORDINATES

  const chartPoints = weeklyRevenue.map((item, index) => ({
    ...item,
    x: 65 + (index * 620) / Math.max(weeklyRevenue.length - 1, 1),
    y: 185 - (item.amount / maxRevenue) * 150,
  }));

  const chartLinePath = chartPoints
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const chartCompleteLinePath = chartLinePath;

  const chartAreaPath = chartPoints.length
    ? `${chartCompleteLinePath} L ${
        chartPoints[chartPoints.length - 1].x
      } 190 L ${chartPoints[0].x} 190 Z`
    : "";

  const chartLabelIndexes = chartPoints
    .map((_, index) => index)
    .filter((index) => {
      if (analyticsPeriod !== "30d") return true;

      return (
        index === 0 ||
        (index + 1) % 5 === 0 ||
        index === chartPoints.length - 1
      );
    });

  // RECENT ORDERS

  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt || b.orderDate) -
        new Date(a.createdAt || a.orderDate)
    )
    .slice(0, 5);

  // UPCOMING DELIVERIES

  const upcomingDeliveries = [...orders]
    .filter(
      (order) =>
        order.status !== "Delivered" && order.deliveryDate
    )
    .sort(
      (a, b) =>
        new Date(a.deliveryDate) - new Date(b.deliveryDate)
    )
    .slice(0, 5);

  // DELIVERY DATE CALCULATIONS

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const threeDaysLater = new Date(today);
  threeDaysLater.setDate(today.getDate() + 3);

  const overdueOrders = orders.filter((order) => {
    if (order.status === "Delivered" || !order.deliveryDate) {
      return false;
    }

    const deliveryDate = new Date(order.deliveryDate);
    deliveryDate.setHours(0, 0, 0, 0);

    return deliveryDate < today;
  });

  const nearDueOrders = orders.filter((order) => {
    if (order.status === "Delivered" || !order.deliveryDate) {
      return false;
    }

    const deliveryDate = new Date(order.deliveryDate);
    deliveryDate.setHours(0, 0, 0, 0);

    return deliveryDate >= today && deliveryDate <= threeDaysLater;
  });

  // PHASE 5.4 — CUSTOM DATE-RANGE REPORTS

  const reportStartDate = new Date(
    `${appliedReportDateRange.startDate}T00:00:00`
  );
  const reportEndDate = new Date(
    `${appliedReportDateRange.endDate}T23:59:59.999`
  );

  function isWithinAppliedReportRange(value) {
    if (!value) return false;

    const date = new Date(value);

    return (
      !Number.isNaN(date.getTime()) &&
      date >= reportStartDate &&
      date <= reportEndDate
    );
  }

  const reportOrders = orders.filter((order) =>
    isWithinAppliedReportRange(order.orderDate)
  );

  const reportCustomers = customers.filter((customer) =>
    isWithinAppliedReportRange(customer.createdAt)
  );

  const reportMeasurements = measurements.filter((record) =>
    isWithinAppliedReportRange(record.createdAt)
  );

  const reportTotalOrders = reportOrders.length;

  const reportTotalOrderValue = reportOrders.reduce(
    (sum, order) =>
      sum + Number(order.price || 0) * Number(order.quantity || 0),
    0
  );

  const reportPendingOrders = reportOrders.filter(
    (order) => order.status === "Pending"
  ).length;

  const reportInProgressOrders = reportOrders.filter(
    (order) => order.status === "In Progress"
  ).length;

  const reportReadyOrders = reportOrders.filter(
    (order) => order.status === "Ready"
  ).length;

  const reportDeliveredOrders = reportOrders.filter(
    (order) => order.status === "Delivered"
  ).length;

  const reportPendingMeasurements = reportMeasurements.filter(
    (record) => record.status === "Pending"
  ).length;

  const firstReportMonth = new Date(
    reportStartDate.getFullYear(),
    reportStartDate.getMonth(),
    1,
    12
  );
  const lastReportMonth = new Date(
    reportEndDate.getFullYear(),
    reportEndDate.getMonth(),
    1,
    12
  );

  const monthlyReports = [];

  for (
    let monthDate = new Date(firstReportMonth);
    monthDate <= lastReportMonth;
    monthDate.setMonth(monthDate.getMonth() + 1)
  ) {
    const year = monthDate.getFullYear();
    const month = String(monthDate.getMonth() + 1).padStart(2, "0");
    const monthKey = `${year}-${month}`;

    const monthOrders = reportOrders.filter(
      (order) =>
        String(order.orderDate || "").slice(0, 7) === monthKey
    );

    const monthCustomers = reportCustomers.filter(
      (customer) =>
        String(customer.createdAt || "").slice(0, 7) === monthKey
    );

    const orderValue = monthOrders.reduce(
      (sum, order) =>
        sum +
        Number(order.price || 0) * Number(order.quantity || 0),
      0
    );

    monthlyReports.push({
      monthKey,
      label: monthDate.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
      }),
      orderCount: monthOrders.length,
      orderValue,
      customerCount: monthCustomers.length,
    });
  }

  const highestMonthlyValue = Math.max(
    ...monthlyReports.map((month) => month.orderValue),
    1
  );

  const highestCustomerGrowth = Math.max(
    ...monthlyReports.map((month) => month.customerCount),
    1
  );

  // CUSTOMER GROWTH

  const totalNewCustomers = reportCustomers.length;

  // PHASE 9 — ADVANCED KPI CALCULATIONS


  // PHASE 9 — ADVANCED KPI CALCULATIONS

  const currentDate = new Date();

  const currentMonthKey = `${currentDate.getFullYear()}-${String(
    currentDate.getMonth() + 1
  ).padStart(2, "0")}`;

  const previousMonthDate = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() - 1,
    1
  );

  const previousMonthKey = `${previousMonthDate.getFullYear()}-${String(
    previousMonthDate.getMonth() + 1
  ).padStart(2, "0")}`;

  // Current and previous month orders

  const currentMonthOrders = orders.filter(
    (order) =>
      String(order.orderDate || "").slice(0, 7) === currentMonthKey
  );

  const previousMonthOrders = orders.filter(
    (order) =>
      String(order.orderDate || "").slice(0, 7) === previousMonthKey
  );

  // Order value calculation

  const calculateOrderValue = (orderList) =>
    orderList.reduce(
      (sum, order) =>
        sum +
        Number(order.price || 0) * Number(order.quantity || 0),
      0
    );

  const currentMonthOrderValue =
    calculateOrderValue(currentMonthOrders);

  const previousMonthOrderValue =
    calculateOrderValue(previousMonthOrders);

  // Average order value across all recorded orders

  const averageOrderValue =
    totalOrders > 0 ? totalOrderValue / totalOrders : 0;

  // Monthly customer registrations

  const currentMonthNewCustomers = customers.filter(
    (customer) =>
      String(customer.createdAt || "").slice(0, 7) === currentMonthKey
  ).length;

  const previousMonthNewCustomers = customers.filter(
    (customer) =>
      String(customer.createdAt || "").slice(0, 7) === previousMonthKey
  ).length;

  // Month-to-month comparison

  
  // MONTH-TO-MONTH COMPARISON
  function getMonthlyChange(current, previous) {
  if (previous === 0 && current > 0) {
    return "New this month";
  }

  if (previous === 0 && current === 0) {
    return "No activity yet";
  }

  const percentage = Math.round(
    ((current - previous) / previous) * 100
  );

  return `${percentage > 0 ? "+" : ""}${percentage}% vs last month`;
}
function getMonthlyTrend(current, previous) {
  if (current > previous) return "up";
  if (current < previous) return "down";

  return "neutral";
}

  
  const orderValueChange = getMonthlyChange(
    currentMonthOrderValue,
    previousMonthOrderValue
  );

  const orderCountChange = getMonthlyChange(
    currentMonthOrders.length,
    previousMonthOrders.length
  );

  const customerGrowthChange = getMonthlyChange(
    currentMonthNewCustomers,
    previousMonthNewCustomers
  );

  const orderValueTrend = getMonthlyTrend(
    currentMonthOrderValue,
    previousMonthOrderValue
  );

  const orderCountTrend = getMonthlyTrend(
    currentMonthOrders.length,
    previousMonthOrders.length
  );

  const customerGrowthTrend = getMonthlyTrend(
    currentMonthNewCustomers,
    previousMonthNewCustomers
  );

    
  
  // CUSTOMER RETENTION ANALYTICS

  const {
  returningCustomers,
  oneTimeCustomers,
  repeatCustomerRate,
  repeatCustomerInsights,
} = calculateCustomerRetention(orders, customers);
  

  
  // GARMENT PERFORMANCE

  const garmentPerformanceMap = reportOrders.reduce(
    (performance, order) => {
      const garment = String(order.garment || "Other").trim() || "Other";

      if (!performance[garment]) {
        performance[garment] = {
          garment,
          count: 0,
          quantity: 0,
          value: 0,
        };
      }

      const quantity = Number(order.quantity) || 1;
      const price = Number(order.price) || 0;

      performance[garment].count += 1;
      performance[garment].quantity += quantity;
      performance[garment].value += price * quantity;

      return performance;
    },
    {}
  );

  const garmentPerformance = Object.values(
    garmentPerformanceMap
  ).sort((a, b) => b.count - a.count);

  const mostPopularGarment = garmentPerformance[0] || {
    garment: "No data",
    count: 0,
    quantity: 0,
    value: 0,
  };

  const highestValueGarment = [...garmentPerformance].sort(
    (a, b) => b.value - a.value
  )[0] || {
    garment: "No data",
    count: 0,
    quantity: 0,
    value: 0,
  };


  // DELIVERY PERFORMANCE

  const deliveryPerformance = {
    delivered: reportDeliveredOrders,

    overdue: reportOrders.filter((order) => {
      if (order.status === "Delivered" || !order.deliveryDate) {
        return false;
      }

      const date = new Date(order.deliveryDate);
      date.setHours(0, 0, 0, 0);

      return date < today;
    }).length,

    onSchedule: reportOrders.filter((order) => {
      if (order.status === "Delivered" || !order.deliveryDate) {
        return false;
      }

      const date = new Date(order.deliveryDate);
      date.setHours(0, 0, 0, 0);

      return date >= today;
    }).length,

    withoutDate: reportOrders.filter(
      (order) =>
        order.status !== "Delivered" && !order.deliveryDate
    ).length,
  };

  const deliveryCompletionRate =
    reportTotalOrders > 0
      ? Math.round(
          (deliveryPerformance.delivered / reportTotalOrders) * 100
        )
      : 0;

  // ORDER STATUS PERFORMANCE

  const orderStatusPerformance = [
    { label: "Pending", count: reportPendingOrders },
    { label: "In Progress", count: reportInProgressOrders },
    { label: "Ready", count: reportReadyOrders },
    { label: "Delivered", count: reportDeliveredOrders },
  ];

  // AUTOMATIC BUSINESS INSIGHTS FOR THE SELECTED PERIOD

  const businessInsights = [];

  if (reportTotalOrders === 0) {
    businessInsights.push(
      "No orders were recorded during the selected date range."
    );
  } else {
    businessInsights.push(
      `${reportTotalOrders} order(s) were recorded during the selected period, with a total order value of ${formatINR(
        reportTotalOrderValue
      )}.`
    );

    if (mostPopularGarment.count > 0) {
      businessInsights.push(
        `${mostPopularGarment.garment} is the most popular order category in this period.`
      );
    }

  if (highestValueGarment.value > 0) {
    businessInsights.push(
      `${highestValueGarment.garment} generates the highest order value in this period (${formatINR(
        highestValueGarment.value
      )}).`
    );
  }


    if (deliveryPerformance.overdue > 0) {
      businessInsights.push(
        `${deliveryPerformance.overdue} order(s) from this period are currently overdue. Review their delivery schedules.`
      );
    } else {
      businessInsights.push(
        "There are currently no overdue deliveries among orders in this period."
      );
    }

    if (reportPendingMeasurements > 0) {
      businessInsights.push(
        `${reportPendingMeasurements} measurement record(s) created during this period are waiting for verification.`
      );
    }

    if (deliveryPerformance.withoutDate > 0) {
      businessInsights.push(
        `${deliveryPerformance.withoutDate} active order(s) from this period do not have a delivery date.`
      );
    }
  }

  // NOTIFICATIONS

  const notifications = [
    ...(pendingMeasurements > 0
      ? [
          {
            id: "pending-measurements",
            type: "pending",
            title: "Pending measurement approvals",
            message: `${pendingMeasurements} measurement record(s) need review.`,
            page: "Verification",
          },
        ]
      : []),

    ...overdueOrders.map((order) => ({
      id: `overdue-${order._id}`,
      type: "overdue",
      title: "Overdue delivery",
      message: `${
        order.orderNumber || "Order"
      } · ${order.customer?.name || "Customer"}`,
      page: "Orders",
    })),

    ...nearDueOrders.map((order) => ({
      id: `upcoming-${order._id}`,
      type: "upcoming",
      title: "Upcoming delivery",
      message: `${
        order.orderNumber || "Order"
      } · ${order.customer?.name || "Customer"}`,
      page: "Orders",
    })),
  ];

  // GREETING AND DATE

  const now = new Date();
  const currentHour = now.getHours();

  const greeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 17
        ? "Good afternoon"
        : "Good evening";

  const formattedDate = now.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const formattedDay = now
    .toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    })
    .toUpperCase();

  // EXPORT BUSINESS REPORT AS CSV

  function handleExportCSV() {
    const csvRows = [
      ["THREAD & NEEDLE - BUSINESS REPORT"],
      ["Generated on", new Date().toLocaleDateString("en-IN")],
      ["Report period", appliedReportDateRange.startDate, "to", appliedReportDateRange.endDate],
      [],

      ["MONTHLY BUSINESS PERFORMANCE"],
      ["Month", "Order Count", "Order Value (INR)", "New Customers"],

      ...monthlyReports.map((month) => [
        month.label,
        month.orderCount,
        month.orderValue,
        month.customerCount,
      ]),

      [],
      ["GARMENT PERFORMANCE"],
      ["Garment", "Number of Orders"],

      ...garmentPerformance.map((item) => [
        item.garment,
        item.count,
      ]),

      [],
      ["DELIVERY PERFORMANCE"],
      ["Category", "Count"],
      ["Delivered", deliveryPerformance.delivered],
      ["On Schedule / Not Yet Due", deliveryPerformance.onSchedule],
      ["Overdue", deliveryPerformance.overdue],
      ["Missing Delivery Date", deliveryPerformance.withoutDate],

      [],
      ["ORDER DETAILS"],
      [
        "Order Number",
        "Customer",
        "Garment",
        "Order Date",
        "Delivery Date",
        "Quantity",
        "Price Per Item (INR)",
        "Total Value (INR)",
        "Status",
      ],

      ...reportOrders.map((order) => [
        order.orderNumber || "",
        order.customer?.name || "Unknown customer",
        order.garment || "",
        order.orderDate || "",
        order.deliveryDate || "",
        order.quantity || 0,
        order.price || 0,
        Number(order.price || 0) * Number(order.quantity || 0),
        order.status || "",
      ]),

      [],
      ["BUSINESS INSIGHTS"],
      ...businessInsights.map((insight, index) => [
        index + 1,
        insight,
      ]),
    ];

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent =
      "\uFEFF" +
      csvRows
        .map((row) => row.map(escapeCSV).join(","))
        .join("\r\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = `tailor-business-report-${appliedReportDateRange.startDate}-to-${appliedReportDateRange.endDate}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(downloadUrl);
  }

  // EXPORT BUSINESS REPORT AS PDF

  function handleExportPDF() {
    const doc = new jsPDF();
    const reportDate = new Date().toLocaleDateString("en-IN");

    const pdfTotalOrders = reportOrders.length;

    const pdfTotalOrderValue = reportOrders.reduce(
      (total, order) =>
        total +
        Number(order.price || 0) * Number(order.quantity || 0),
      0
    );

    const pdfPendingOrders = reportOrders.filter(
      (order) => order.status === "Pending"
    ).length;

    const pdfDeliveredOrders = reportOrders.filter(
      (order) => order.status === "Delivered"
    ).length;

    const garmentSummary = [
      "Shirt",
      "Pant",
      "Shirt & Pant",
      "Other",
    ].map((garment) => {
      const matchingOrders = reportOrders.filter(
        (order) => order.garment === garment
      );

      return [
        garment,
        matchingOrders.length,
        formatINR(
          matchingOrders.reduce(
            (total, order) =>
              total +
              Number(order.price || 0) *
                Number(order.quantity || 0),
            0
          )
        ),
      ];
    });

    const orderRows = reportOrders.map((order) => [
      order.orderNumber || "—",
      order.customer?.name || order.customerName || "—",
      order.garment || "—",
      order.orderDate
        ? new Date(order.orderDate).toLocaleDateString("en-IN")
        : "—",
      order.deliveryDate
        ? new Date(order.deliveryDate).toLocaleDateString("en-IN")
        : "—",
      order.quantity || 0,
      formatINR(
        Number(order.price || 0) * Number(order.quantity || 0)
      ),
      order.status || "—",
    ]);

    // REPORT HEADING

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("THREAD & NEEDLE", 14, 20);

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(
      "Tailor Management System - Business Report",
      14,
      28
    );
    doc.text(`Generated on: ${reportDate}`, 14, 35);
    doc.text(`Report period: ${appliedReportDateRange.startDate} to ${appliedReportDateRange.endDate}`, 14, 42);

    // BUSINESS SUMMARY

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Business Summary", 14, 53);

    autoTable(doc, {
      startY: 58,
      head: [["Business Metric", "Value"]],
      body: [
        ["New Customers", reportCustomers.length],
        ["Total Orders", pdfTotalOrders],
        ["Total Order Value", formatINR(pdfTotalOrderValue)],
        ["Pending Orders", pdfPendingOrders],
        ["Delivered Orders", pdfDeliveredOrders],
      ],
      theme: "grid",
      headStyles: { fillColor: [91, 75, 57] },
    });

    // MONTHLY PERFORMANCE

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 12,
      head: [["Month", "Orders", "Order Value", "New Customers"]],
      body: monthlyReports.map((month) => [
        month.label,
        month.orderCount,
        formatINR(month.orderValue),
        month.customerCount,
      ]),
      theme: "grid",
      headStyles: { fillColor: [91, 75, 57] },
    });

    // GARMENT PERFORMANCE

    doc.addPage();
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Garment Performance", 14, 20);

    autoTable(doc, {
      startY: 26,
      head: [["Garment", "Number of Orders", "Order Value"]],
      body: garmentSummary,
      theme: "grid",
      headStyles: { fillColor: [91, 75, 57] },
    });

    // ORDER DETAILS

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Order Details", 14, doc.lastAutoTable.finalY + 16);

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 21,
      head: [[
        "Order ID",
        "Customer",
        "Garment",
        "Order Date",
        "Delivery",
        "Qty",
        "Value",
        "Status",
      ]],
      body: orderRows.length
        ? orderRows
        : [["No orders found", "", "", "", "", "", "", ""]],
      theme: "grid",
      styles: { fontSize: 7, cellPadding: 2 },
      headStyles: { fillColor: [91, 75, 57] },
    });

    // BUSINESS INSIGHTS

    doc.addPage();
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Business Insights", 14, 20);

    const insightRows = businessInsights.length
      ? businessInsights.map((insight) => [insight])
      : [["No business insights available"]];

    autoTable(doc, {
      startY: 26,
      head: [["Insight"]],
      body: insightRows,
      theme: "grid",
      headStyles: { fillColor: [91, 75, 57] },
    });

    // PAGE NUMBERS

    const pageCount = doc.internal.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {
      doc.setPage(page);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");

      doc.text(
        `THREAD & NEEDLE | Page ${page} of ${pageCount}`,
        14,
        doc.internal.pageSize.height - 10
      );
    }

    // DOWNLOAD PDF

    doc.save(
      `tailor-business-report-${appliedReportDateRange.startDate}-to-${appliedReportDateRange.endDate}.pdf`
    );
  }

  if (authLoading) {
    return (
      <div className="auth-loading">
        Checking your login session...
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-container">
      {mobileMenu && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Scissors size={23} />
          </div>

          <div>
            <h2>THREAD & NEEDLE</h2>
            <span>TAILOR MANAGEMENT</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation
  .filter(
  (item) =>
    (item.name !== "Staff Management" &&
      item.name !== "Activity Logs") ||
    user.role === "admin"
)
  .map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => handleNavigation(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>

                {item.name === "Verification" &&
                  pendingMeasurements > 0 && (
                    <span className="nav-count">
                      {pendingMeasurements}
                    </span>
                  )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-label management-label">
          PREFERENCES
        </div>

        <button
          className={`nav-item ${
            activePage === "Settings" ? "active" : ""
          }`}
          onClick={() => handleNavigation("Settings")}
        >
          <Settings size={19} />
          <span>Settings</span>
        </button>

        <div className="sidebar-bottom">
          <div className="tailor-card">
            <div className="tailor-avatar">
              <Scissors size={20} />
            </div>

            <div>
              <strong>{user.name || "User"}</strong>
              <span>
                {user.role === "admin" ? "Administrator" : "Staff"}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="nav-item logout-button"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Log out</span>
          </button>

          <div className="version">VERSION 1.0.0</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMobileMenu(true)}
            >
              <Menu size={22} />
            </button>

            <div className="breadcrumb">
              Workspace <span>/</span>{" "}
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="today-date">
              <CalendarDays size={16} />
              <span>{formattedDate}</span>
            </div>

            <div className="notification-wrapper">
              <button
                className="icon-button"
                aria-label="Notifications"
                aria-expanded={notificationOpen}
                onClick={() =>
                  setNotificationOpen(!notificationOpen)
                }
              >
                <Bell size={19} />

                {notifications.length > 0 && (
                  <span className="notification-dot" />
                )}
              </button>

              {notificationOpen && (
                <div className="notification-panel">
                  <div className="notification-header">
                    <strong>Notifications</strong>
                    <span>{notifications.length} alerts</span>
                  </div>

                  <div className="notification-list">
                    {notifications.length > 0 ? (
                      notifications.map((notification) => (
                        <button
                          key={notification.id}
                          className="notification-item"
                          onClick={() => {
                            handleNavigation(notification.page);
                            setNotificationOpen(false);
                          }}
                        >
                          <div
                            className={`notification-icon ${notification.type}`}
                          >
                            {notification.type === "pending" ? (
                              <ClipboardCheck size={17} />
                            ) : notification.type === "overdue" ? (
                              <CircleAlert size={17} />
                            ) : (
                              <CalendarDays size={17} />
                            )}
                          </div>

                          <div>
                            <strong>{notification.title}</strong>
                            <p>{notification.message}</p>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="notification-empty">
                        <CheckCircle2 size={24} />
                        <p>You're all caught up!</p>
                        <span>No new notifications.</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="profile-avatar">
              {(user.name || "U")
                .split(" ")
                .filter(Boolean)
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-section">
            <div>
              <span className="eyebrow">{formattedDay}</span>

              <h1 className="greeting-title">
                {greeting}, {user.name || "there"}
              </h1>

              <p>
                {activePage === "Overview"
                  ? "Here is what's happening in your tailoring business today."
                  : `Manage your ${activePage.toLowerCase()} records here.`}
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={() => {
                setOpenOrderForm(true);
                handleNavigation("Orders");
              }}
            >
              <Plus size={18} />
              New Order
            </button>

            <button
              className="primary-button"
              onClick={() => {
                setOpenCustomerForm(true);
                handleNavigation("Customers");
              }}
            >
              <Plus size={18} />
              Add Customer
            </button>
          </section>

          {activePage === "Overview" && dashboardLoading && (
            <div className="empty-state">
              Loading dashboard data...
            </div>
          )}

          {activePage === "Overview" && dashboardError && (
            <div className="empty-state">
              <p>{dashboardError}</p>

              <button
                className="secondary-button"
                onClick={() => {
                  setDashboardLoading(true);
                  refreshDashboardData();
                }}
              >
                Try Again
              </button>
            </div>
          )}

          {activePage === "Overview" &&
            !dashboardLoading &&
            !dashboardError &&
            lastUpdated && (
              <p className="dashboard-updated">
                Last updated:{" "}
                {lastUpdated.toLocaleTimeString("en-IN")}
              </p>
            )}

          {activePage === "Overview" ? (
            <>
              <section className="stats-grid">
                <StatCard
                  title="Total Customers"
                  value={totalCustomers}
                  change="Live data"
                  description="Registered customers"
                  icon={Users}
                  trend="up"
                />

  <StatCard
    title="This Month's Order Value"
    value={formatINR(currentMonthOrderValue)}
    change={orderValueChange}
    description="Compared with last month"
    icon={IndianRupee}
    trend={orderValueTrend}
  />

  <StatCard
    title="Orders This Month"
    value={currentMonthOrders.length}
    change={orderCountChange}
    description="Monthly order count"
    icon={ShoppingBag}
    trend={orderCountTrend}
  />

  <StatCard
    title="Average Order Value"
    value={formatINR(averageOrderValue)}
    change="All-time average"
    description="Average value per order"
    icon={IndianRupee}
    trend="neutral"
  />

  <StatCard
    title="New Customers This Month"
    value={currentMonthNewCustomers}
    change={customerGrowthChange}
    description="Compared with last month"
    icon={Users}
    trend={customerGrowthTrend}

  />

    <StatCard
    title="Returning Customers"
    value={returningCustomers}
    change={`${oneTimeCustomers} one-time customers`}
    description="Customers with multiple orders"
    icon={Users}
    trend="up"
  />

  <StatCard
    title="Repeat Customer Rate"
    value={`${repeatCustomerRate}%`}
    change="Customer retention"
    description="Percentage of returning customers"
    icon={Activity}
    trend="neutral"
  />





                <StatCard
                  title="Approved Measurements"
                  value={approvedMeasurements}
                  change="Live data"
                  description="Successfully verified"
                  icon={CheckCircle2}
                  trend="up"
                />

                <StatCard
                  title="Pending Verification"
                  value={pendingMeasurements}
                  change="Needs attention"
                  description="Awaiting approval"
                  icon={Clock}
                  trend="neutral"
                />

                <StatCard
                  title="Total Order Value"
                  value={formatINR(totalOrderValue)}
                  change="Live data"
                  description="Value of all orders"
                  icon={IndianRupee}
                  trend="up"
                />
              </section>

              <section className="middle-grid">
                <div className="panel revenue-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="panel-kicker">
                        ORDER VALUE OVERVIEW
                      </span>
                      <h3>Order Value Overview</h3>
                    </div>

                    <select
                      className="period-button period-select"
                      value={analyticsPeriod}
                      onChange={(event) =>
                        setAnalyticsPeriod(event.target.value)
                      }
                    >
                      <option value="7d">Last 7 days</option>
                      <option value="30d">Last 30 days</option>
                      <option value="12m">Last 12 months</option>
                    </select>
                  </div>

                  <div className="revenue-total">
                    <h2>{formatINR(selectedPeriodTotal)}</h2>
                    <span className="positive-change">
                      Order value in selected period
                    </span>
                  </div>

                  <div className="analytics-chart">
                    <svg
                      className="analytics-svg"
                      viewBox="0 0 700 230"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label="Order value trend chart"
                    >
                      <defs>
                        <linearGradient
                          id="analyticsAreaGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#92734f"
                            stopOpacity="0.28"
                          />
                          <stop
                            offset="100%"
                            stopColor="#92734f"
                            stopOpacity="0.02"
                          />
                        </linearGradient>
                      </defs>

                      {[35, 72, 109, 146, 185].map((y, index) => (
                        <g key={y}>
                          <line
                            x1="58"
                            y1={y}
                            x2="690"
                            y2={y}
                            stroke="#eeeae2"
                            strokeDasharray="4 5"
                          />

                          <text
                            x="50"
                            y={y + 3}
                            textAnchor="end"
                            fill="#aaa79c"
                            fontSize="10"
                          >
                            {formatINR(maxRevenue * (1 - index * 0.25))}
                          </text>
                        </g>
                      ))}

                      {chartAreaPath && (
                        <path
                          d={chartAreaPath}
                          fill="url(#analyticsAreaGradient)"
                        />
                      )}

                      {chartCompleteLinePath && (
                        <path
                          d={chartCompleteLinePath}
                          fill="none"
                          stroke="#92734f"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {chartPoints.map((point, index) => (
                        <circle
                          key={`${point.day}-${index}`}
                          cx={point.x}
                          cy={point.y}
                          r="4"
                          fill="#92734f"
                          stroke="#fff"
                          strokeWidth="2"
                        >
                          <title>
                            {`${point.day}: ${formatINR(point.amount)}`}
                          </title>
                        </circle>
                      ))}

                      {chartLabelIndexes.map((index) => {
                        const point = chartPoints[index];

                        return (
                          <text
                            key={`chart-label-${index}`}
                            x={point.x}
                            y="215"
                            textAnchor={
                              index === 0
                                ? "start"
                                : index === chartPoints.length - 1
                                  ? "end"
                                  : "middle"
                            }
                            fill="#99968c"
                            fontSize="10"
                          >
                            {point.day}
                          </text>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                <div className="panel order-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="panel-kicker">
                        ORDER SUMMARY
                      </span>
                      <h3>Order Status</h3>
                    </div>

                    <ShoppingBag
                      size={19}
                      className="heading-icon"
                    />
                  </div>

                  <div className="order-total">
                    <h2>{totalOrders}</h2>
                    <span>Total orders</span>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-completed"
                      style={{ width: `${deliveredPercentage}%` }}
                    />

                    <div
                      className="progress-pending"
                      style={{ width: `${activePercentage}%` }}
                    />

                    <div
                      className="progress-delivered"
                      style={{ width: `${pendingPercentage}%` }}
                    />
                  </div>

                  <div className="order-legend">
                    <OrderLegend
                      label="Delivered"
                      count={deliveredOrders}
                      color="brown"
                    />

                    <OrderLegend
                      label="In Progress"
                      count={inProgressOrders + readyOrders}
                      color="gold"
                    />

                    <OrderLegend
                      label="Pending"
                      count={pendingOrders}
                      color="gray"
                    />
                  </div>
                </div>
              </section>

              <section className="panel customers-panel">
                <div className="panel-heading customers-heading">
                  <div>
                    <span className="panel-kicker">
                      CUSTOMER DIRECTORY
                    </span>
                    <h3>Recent Customers</h3>
                    <p>Manage your latest customer records.</p>
                  </div>

                  <button
                    className="secondary-button"
                    onClick={() => handleNavigation("Customers")}
                  >
                    View all customers
                    <ArrowUpRight size={16} />
                  </button>
                </div>

                <div className="table-toolbar">
                  <div className="search-box">
                    <Search size={17} />

                    <input
                      type="text"
                      placeholder="Search by name, phone or ID..."
                      value={search}
                      onChange={(event) =>
                        setSearch(event.target.value)
                      }
                    />
                  </div>

                  <button
                    className="sort-button"
                    onClick={() => setNewestFirst(!newestFirst)}
                  >
                    <CalendarDays size={16} />
                    {newestFirst ? "Newest first" : "Oldest first"}
                    <ChevronDown size={14} />
                  </button>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>CUSTOMER</th>
                        <th>CUSTOMER ID</th>
                        <th>CLOTHING</th>
                        <th>DATE ADDED</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredCustomers.map((customer) => (
                        <tr key={customer._id}>
                          <td>
                            <div className="customer-name">
                              <div className="customer-avatar">
                                {(customer.name || "?").charAt(0)}
                              </div>

                              <div>
                                <strong>{customer.name}</strong>
                                <span>{customer.phone}</span>
                              </div>
                            </div>
                          </td>

                          <td className="customer-id">
                            {`CUS-${customer._id
                              .slice(-6)
                              .toUpperCase()}`}
                          </td>

                          <td>
                            {[
                              ...new Set(
                                measurements
                                  .filter(
                                    (record) =>
                                      String(
                                        record.customer?._id ||
                                          record.customer
                                      ) === String(customer._id)
                                  )
                                  .flatMap((record) => [
                                    ...(record.shirt ? ["Shirt"] : []),
                                    ...(record.pant ? ["Pant"] : []),
                                  ])
                              ),
                            ].join(" & ") || "Not recorded"}
                          </td>

                          <td>
                            {customer.createdAt
                              ? new Date(
                                  customer.createdAt
                                ).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "N/A"}
                          </td>

                          <td>
                            <StatusBadge
                              status={
                                measurements.find(
                                  (record) =>
                                    String(
                                      record.customer?._id ||
                                        record.customer
                                    ) === String(customer._id)
                                )?.status || "No Measurements"
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {filteredCustomers.length === 0 && (
                    <div className="empty-state">
                      No customers found. Try another search.
                    </div>
                  )}
                </div>

                <div className="table-footer">
                  Showing {filteredCustomers.length} of{" "}
                  {customers.length} customers
                </div>
              </section>

              <section className="dashboard-lower-grid">
                {/* RECENT ORDERS */}

                <div className="panel dashboard-list-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="panel-kicker">
                        ORDER MANAGEMENT
                      </span>
                      <h3>Recent Orders</h3>
                      <p>Your latest five orders.</p>
                    </div>

                    <button
                      className="secondary-button"
                      onClick={() => handleNavigation("Orders")}
                    >
                      View orders
                      <ArrowUpRight size={16} />
                    </button>
                  </div>

                  <div className="dashboard-list">
                    {recentOrders.length > 0 ? (
                      recentOrders.map((order) => (
                        <div
                          className="dashboard-list-item"
                          key={order._id}
                        >
                          <div className="dashboard-list-info">
                            <strong>
                              {order.orderNumber || "Order"}
                            </strong>
                            <span>
                              {order.customer?.name ||
                                "Unknown customer"}
                            </span>
                          </div>

                          <div className="dashboard-list-meta">
                            <strong>
                              {formatINR(
                                Number(order.price || 0) *
                                  Number(order.quantity || 0)
                              )}
                            </strong>
                            <StatusBadge status={order.status} />
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="empty-state">
                        No orders have been created yet.
                      </div>
                    )}
                  </div>
                </div>

                {/* UPCOMING DELIVERIES */}

                <div className="panel dashboard-list-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="panel-kicker">
                        DELIVERY SCHEDULE
                      </span>
                      <h3>Upcoming Deliveries</h3>
                      <p>Track pending customer deliveries.</p>
                    </div>

                    <Clock size={20} className="heading-icon" />
                  </div>

                  <div className="dashboard-list">
                    {upcomingDeliveries.length > 0 ? (
                      upcomingDeliveries.map((order) => {
                        const deliveryDate = new Date(
                          order.deliveryDate
                        );
                        const deliveryDay = new Date();
                        deliveryDay.setHours(0, 0, 0, 0);

                        const isOverdue =
                          deliveryDate < deliveryDay;

                        return (
                          <div
                            className="dashboard-list-item"
                            key={order._id}
                          >
                            <div className="dashboard-list-info">
                              <strong>
                                {order.customer?.name ||
                                  "Unknown customer"}
                              </strong>
                              <span>
                                {order.orderNumber || "Order"}
                              </span>
                            </div>

                            <div className="dashboard-list-meta">
                              <strong
                                className={
                                  isOverdue ? "overdue-text" : ""
                                }
                              >
                                {deliveryDate.toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  }
                                )}
                              </strong>

                              <span
                                className={
                                  isOverdue
                                    ? "overdue-label"
                                    : "delivery-label"
                                }
                              >
                                {isOverdue
                                  ? "Overdue"
                                  : "Scheduled"}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty-state">
                        No upcoming deliveries.
                      </div>
                    )}
                  </div>
                </div>
              </section>


{/* TOP REPEAT CUSTOMERS */}

<section className="panel repeat-customers-panel">
  <div className="panel-heading">
    <div>
      <span className="panel-kicker">
        CUSTOMER LOYALTY
      </span>
      <h3>Top Repeat Customers</h3>
      <p>Customers who have placed multiple orders, ranked by total spending.</p>
    </div>

    <Users size={20} className="heading-icon" />
  </div>

  {repeatCustomerInsights.length > 0 ? (
    <div className="repeat-customers-table-wrapper">
      <table className="repeat-customers-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Orders</th>
            <th>Total Spent</th>
          </tr>
        </thead>

        <tbody>
          {repeatCustomerInsights.map((customer) => (
            <tr key={customer.customerId}>
              <td>
                <div className="repeat-customer-info">
                  <strong>{customer.name}</strong>
                  <span>{customer.phone}</span>
                </div>
              </td>

              <td>
                <span className="repeat-order-count">
                  {customer.orderCount}
                </span>
              </td>

              <td>
                <strong>
                  {formatINR(customer.totalSpent)}
                </strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="empty-state">
      No repeat customers yet. Customer loyalty insights will appear here after customers place multiple orders.
    </div>
  )}
</section>


              {/* PHASE 5.2 — REPORTS & BUSINESS INSIGHTS */}

              <section className="reports-section">
                <div className="reports-title">
                  <div>
                    <span className="panel-kicker">
                      BUSINESS INTELLIGENCE
                    </span>
                    <h2>Reports & Business Insights</h2>
                    <p>
                      Understand your business performance using your
                      saved records.
                    </p>
                  </div>

                  <div className="report-export-actions">
                    <button
                      className="secondary-button"
                      onClick={handleExportCSV}
                    >
                      Export CSV
                    </button>

                    <button
                      className="primary-button"
                      onClick={handleExportPDF}
                    >
                      Export PDF Report
                    </button>
                  </div>
                </div>

                <div className="report-filter-panel">
                  <div className="report-filter-heading">
                    <div>
                      <span className="panel-kicker">
                        CUSTOM REPORT PERIOD
                      </span>
                      <p>
                        Select a start and end date, then apply the
                        range to update every report and export.
                      </p>
                    </div>

                    <span className="report-active-range">
                      Active:{" "}
                      {new Date(
                        `${appliedReportDateRange.startDate}T12:00:00`
                      ).toLocaleDateString("en-IN")}{" "}
                      –{" "}
                      {new Date(
                        `${appliedReportDateRange.endDate}T12:00:00`
                      ).toLocaleDateString("en-IN")}
                    </span>
                  </div>

                  <div className="report-filter-controls">
                    <label className="report-date-field">
                      <span>Start date</span>
                      <input
                        type="date"
                        value={reportDateRange.startDate}
                        max={reportDateRange.endDate || undefined}
                        onChange={(event) => {
                          setReportDateRange((current) => ({
                            ...current,
                            startDate: event.target.value,
                          }));
                          setReportRangeError("");
                        }}
                      />
                    </label>

                    <label className="report-date-field">
                      <span>End date</span>
                      <input
                        type="date"
                        value={reportDateRange.endDate}
                        min={reportDateRange.startDate || undefined}
                        onChange={(event) => {
                          setReportDateRange((current) => ({
                            ...current,
                            endDate: event.target.value,
                          }));
                          setReportRangeError("");
                        }}
                      />
                    </label>

                    <div className="report-filter-buttons">
                      <button
                        className="primary-button"
                        onClick={handleApplyReportRange}
                      >
                        Apply Filters
                      </button>

                      <button
                        className="secondary-button"
                        onClick={handleResetReportRange}
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  {reportRangeError && (
                    <p className="report-filter-error" role="alert">
                      {reportRangeError}
                    </p>
                  )}
                </div>

                <div className="reports-grid">
                  {/* MONTHLY ORDER VALUE */}

                  <div className="panel report-panel">
                    <div className="panel-heading">
                      <div>
                        <span className="panel-kicker">
                          SELECTED PERIOD
                        </span>
                        <h3>Monthly Order Value</h3>
                      </div>

                      <IndianRupee
                        size={20}
                        className="heading-icon"
                      />
                    </div>

                    <div className="report-chart">
                      {monthlyReports.map((month) => (
                        <div
                          className="report-bar-row"
                          key={month.monthKey}
                        >
                          <span>{month.label}</span>

                          <div className="report-bar-track">
                            <div
                              className="report-bar"
                              style={{
                                width: `${
                                  (month.orderValue /
                                    highestMonthlyValue) *
                                  100
                                }%`,
                              }}
                            />
                          </div>

                          <strong>
                            {formatINR(month.orderValue)}
                          </strong>
                        </div>
                      ))}
                    </div>

                    <div className="report-summary">
                      <strong>
                        {formatINR(
                          monthlyReports.reduce(
                            (sum, month) =>
                              sum + month.orderValue,
                            0
                          )
                        )}
                      </strong>
                      <span>
                        Order value across the selected period
                      </span>
                    </div>
                  </div>

                  {/* CUSTOMER GROWTH */}

                  <div className="panel report-panel">
                    <div className="panel-heading">
                      <div>
                        <span className="panel-kicker">
                          CUSTOMER REGISTRATIONS
                        </span>
                        <h3>Customer Growth</h3>
                      </div>

                      <Users size={20} className="heading-icon" />
                    </div>

                    <div className="report-chart">
                      {monthlyReports.map((month) => (
                        <div
                          className="report-bar-row"
                          key={month.monthKey}
                        >
                          <span>{month.label}</span>

                          <div className="report-bar-track">
                            <div
                              className="report-bar customer-growth-bar"
                              style={{
                                width: `${
                                  (month.customerCount /
                                    highestCustomerGrowth) *
                                  100
                                }%`,
                              }}
                            />
                          </div>

                          <strong>{month.customerCount}</strong>
                        </div>
                      ))}
                    </div>

                    <div className="report-summary">
                      <strong>{totalNewCustomers}</strong>
                      <span>
                        New customers registered in the selected period
                      </span>
                    </div>
                  </div>

                  {/* DELIVERY PERFORMANCE */}

                  <div className="panel report-panel">
                    <div className="panel-heading">
                      <div>
                        <span className="panel-kicker">
                          DELIVERY TRACKING
                        </span>
                        <h3>Delivery Performance</h3>
                      </div>

                      <CalendarDays
                        size={20}
                        className="heading-icon"
                      />
                    </div>

                    <div className="delivery-rate">
                      <strong>{deliveryCompletionRate}%</strong>
                      <span>Orders marked as delivered</span>
                    </div>

                    <div className="delivery-progress-track">
                      <div
                        className="delivery-progress-fill"
                        style={{
                          width: `${deliveryCompletionRate}%`,
                        }}
                      />
                    </div>

                    <div className="performance-list">
                      <div>
                        <span>Delivered</span>
                        <strong>
                          {deliveryPerformance.delivered}
                        </strong>
                      </div>

                      <div>
                        <span>On schedule / not yet due</span>
                        <strong>
                          {deliveryPerformance.onSchedule}
                        </strong>
                      </div>

                      <div>
                        <span>Overdue</span>
                        <strong className="overdue-text">
                          {deliveryPerformance.overdue}
                        </strong>
                      </div>

                      <div>
                        <span>Missing delivery date</span>
                        <strong>
                          {deliveryPerformance.withoutDate}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* ORDER PERFORMANCE */}

                  <div className="panel report-panel">
                    <div className="panel-heading">
                      <div>
                        <span className="panel-kicker">
                          ORDER ANALYSIS
                        </span>
                        <h3>Order Performance</h3>
                      </div>

                      <ShoppingBag
                        size={20}
                        className="heading-icon"
                      />
                    </div>

                    <div className="performance-list garment-list">
                      {garmentPerformance.map((item) => (
                        <div key={item.garment}>
                          <span>{item.garment}</span>
                          <strong>{item.count}</strong>
                        </div>
                      ))}
                    </div>

                    <div className="report-divider" />

                    <span className="panel-kicker">
                      ORDER STATUS BREAKDOWN
                    </span>

                    <div className="performance-list">
                      {orderStatusPerformance.map((item) => (
                        <div key={item.label}>
                          <span>{item.label}</span>
                          <strong>{item.count}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* BUSINESS INSIGHTS */}

                <div className="panel insights-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="panel-kicker">
                        SMART BUSINESS SUMMARY
                      </span>
                      <h3>Business Insights</h3>
                      <p>
                        Automatically generated from records in the selected date range.
                      </p>
                    </div>

                    <CheckCircle2
                      size={21}
                      className="heading-icon"
                    />
                  </div>

                  <div className="insights-list">
                    {businessInsights.map((insight, index) => (
                      <div className="insight-item" key={index}>
                        <span className="insight-number">
                          {index + 1}
                        </span>
                        <p>{insight}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <footer className="footer">
                <span>© 2026 Thread & Needle</span>
                <span>
                  Crafted for better tailoring management.
                </span>
              </footer>
            </>
          ) : activePage === "Customers" ? (
            <CustomerManagement
  autoOpenAddForm={openCustomerForm}
  onAddFormOpened={handleCustomerAddFormOpened}
  role={user.role}
/>
          ) : activePage === "Measurements" ? (
            <Measurements />
          ) : activePage === "Verification" ? (
            <Verification role={user.role} />
          ) : activePage === "Orders" ? (
  <Orders
    autoOpenAddForm={openOrderForm}
    onAddFormOpened={handleOrderAddFormOpened}
    role={user.role}
  />
) : activePage === "Staff Management" && user.role === "admin" ? (
  <StaffManagement />
  ) : activePage === "Activity Logs" && user.role === "admin" ? (
  <ActivityLogs />
) : activePage === "Settings" ? (
            <SettingsPanel />
          ) : (
            <section className="panel placeholder-panel">
              <div className="placeholder-icon">
                <Scissors size={28} />
              </div>

              <h2>{activePage} module</h2>

              <p>
                Your {activePage.toLowerCase()} module will be
                developed in the next step.
              </p>

              <button
                className="primary-button"
                onClick={() => handleNavigation("Overview")}
              >
                Back to Overview
              </button>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

function SettingsPanel() {
  const defaultSettings = {
    businessName: "THREAD & NEEDLE",
    phone: "",
    email: "",
    address: "",
  };

  const [formData, setFormData] = useState(() => {
    try {
      const savedSettings = localStorage.getItem(
        "thread-and-needle-settings"
      );

      return savedSettings
        ? { ...defaultSettings, ...JSON.parse(savedSettings) }
        : defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  const [saveMessage, setSaveMessage] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setSaveMessage("");
  }

  function handleSave(event) {
    event.preventDefault();

    try {
      localStorage.setItem(
        "thread-and-needle-settings",
        JSON.stringify(formData)
      );
      setSaveMessage("Business settings saved in this browser.");
    } catch {
      setSaveMessage(
        "Unable to save settings. Please check your browser storage settings."
      );
    }
  }

  function handleReset() {
    setFormData(defaultSettings);

    try {
      localStorage.removeItem("thread-and-needle-settings");
      setSaveMessage("Business settings have been reset.");
    } catch {
      setSaveMessage("Unable to reset settings in this browser.");
    }
  }

  return (
    <section className="settings-page">
      <div className="settings-intro">
        <div>
          <span className="panel-kicker">WORKSPACE PREFERENCES</span>
          <h2>Settings</h2>
          <p>
            Manage your shop information and review the system defaults
            used throughout Thread & Needle.
          </p>
        </div>

        <div className="settings-intro-icon">
          <Settings size={24} />
        </div>
      </div>

      <form className="settings-form" onSubmit={handleSave}>
        <section className="panel settings-card">
          <div className="settings-card-heading">
            <div className="settings-card-icon">
              <Scissors size={19} />
            </div>
            <div>
              <h3>Business Profile</h3>
              <p>Basic information displayed for your tailoring business.</p>
            </div>
          </div>

          <div className="settings-fields-grid">
            <label className="settings-field">
              <span>Business name</span>
              <input
                type="text"
                name="businessName"
                value={formData.businessName}
                onChange={handleChange}
                placeholder="Enter your business name"
                required
                maxLength={80}
              />
            </label>

            <label className="settings-field">
              <span>Business phone</span>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter contact number"
                maxLength={20}
              />
            </label>

            <label className="settings-field">
              <span>Business email</span>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter business email"
                maxLength={120}
              />
            </label>

            <label className="settings-field settings-field-full">
              <span>Business address</span>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Enter your shop address"
                rows={3}
                maxLength={300}
              />
            </label>
          </div>

          <div className="settings-form-actions">
            <button className="primary-button" type="submit">
              Save Changes
            </button>

            <button
              className="secondary-button"
              type="button"
              onClick={handleReset}
            >
              Reset
            </button>
          </div>

          {saveMessage && (
            <p className="settings-save-message" role="status">
              <CheckCircle2 size={16} />
              {saveMessage}
            </p>
          )}
        </section>
      </form>

      <section className="panel settings-card settings-preferences-card">
        <div className="settings-card-heading">
          <div className="settings-card-icon">
            <Ruler size={19} />
          </div>
          <div>
            <h3>System Preferences</h3>
            <p>These defaults match the current tailoring workflow.</p>
          </div>
        </div>

        <div className="settings-preference-list">
          <div className="settings-preference-row">
            <div>
              <strong>Measurement units</strong>
              <span>Measurements are recorded in both supported units.</span>
            </div>
            <span className="settings-value">Inches + cm</span>
          </div>

          <div className="settings-preference-row">
            <div>
              <strong>Currency</strong>
              <span>Prices and order values use Indian Rupees.</span>
            </div>
            <span className="settings-value">INR (₹)</span>
          </div>

          <div className="settings-preference-row">
            <div>
              <strong>Operational data</strong>
              <span>
                Customer, measurement, and order records use the MongoDB database.
              </span>
            </div>
            <span className="settings-value">MongoDB</span>
          </div>
        </div>
      </section>

      <div className="settings-note">
        <strong>About local settings</strong>
        <p>
          Business profile details on this page are saved in this browser
          only. They are not uploaded to MongoDB or shared with other devices.
        </p>
      </div>
    </section>
  );
}


function StatCard({
  title,
  value,
  change,
  description,
  icon: Icon,
  trend,
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>

        <div className="stat-icon">
          <Icon size={19} />
        </div>
      </div>

      <h2>{value}</h2>

      <div className="stat-bottom">
        <span
          className={
            trend === "up"
              ? "positive-change"
              : trend === "down"
              ? "negative-change"
              : "neutral-change"
          }
        >
          {trend === "up" && <ArrowUpRight size={14} />}
          {trend === "down" && <ArrowDownRight size={14} />}
          {trend === "neutral" && <CircleAlert size={14} />}

          {change}
        </span>

        <span>{description}</span>
      </div>
    </div>
  );
}


function OrderLegend({ label, count, color }) {
  return (
    <div className="legend-item">
      <div className="legend-label">
        <span className={`legend-dot ${color}`} />
        {label}
      </div>

      <strong>{count}</strong>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span className={`status-badge ${status.toLowerCase()}`}>
      {status}
    </span>
  );
}

export default App;
