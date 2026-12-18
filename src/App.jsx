import {
  calculateMonthlyReports,
  calculateGarmentPerformance,
  calculateDeliveryPerformance,
    calculateReportOrderStatus,
     calculateBusinessInsights,
     calculateReportDateFilters,
     calculateReportSummary,
} from "./utils/reportAnalytics";
import { useDashboard } from "./hooks/useDashboard";
import { useReportExport } from "./hooks/useReportExport";
import CustomerManagement from "./components/CustomerManagement";
import Login from "./components/Login";
import Measurements from "./components/Measurements";
import Verification from "./components/Verification";
import Orders from "./components/Orders";
import {
  calculateCustomerRetention,
  calculateOrderMetrics,
  calculateRevenueAnalytics,
  calculateRevenueChart,
  calculateMonthlyKPIs,
  calculateDashboardNotifications,
  calculateDeliveryDateMetrics,
  calculateRecentOrders,
  calculateFilteredCustomers,
} from "./utils/dashboardAnalytics";
import StaffManagement from "./components/StaffManagement"; 
import GarmentTemplates from "./components/GarmentTemplates";
import ActivityLogs from "./components/ActivityLogs";
import SettingsPanel from "./components/SettingsPanel";
import DashboardStats from "./layouts/DashboardStats";
import OrderSummary from "./layouts/OrderSummary";
import RecentCustomers from "./layouts/RecentCustomers";
import RepeatCustomers from "./layouts/RepeatCustomers";
import ReportControls from "./layouts/ReportControls";
import MonthlyReportCharts from "./layouts/MonthlyReportCharts";
import ReportPerformance from "./layouts/ReportPerformance";
import BusinessInsights from "./layouts/BusinessInsights";
import {getDashboardGreeting} from "./utils/dateUtils";
import { formatINR } from "./utils/currencyUtils";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./hooks/useAuth";
import { useReportFilters  } from "./hooks/useReportFilters";
import { Scissors} from "lucide-react";
import AppSidebar from "./layouts/AppSidebar";
import AppHeader from "./layouts/AppHeader";
import WelcomeSection from "./layouts/WelcomeSection";
import DashboardStatus from "./layouts/DashboardStatus";
import RevenueChart from "./layouts/RevenueChart";
import RecentOrders from "./layouts/RecentOrders";
import UpcomingDeliveries from "./layouts/UpcomingDeliveries";
import "./App.css";
import "./DashboardExperience.css";
function App() {
  const [activePage, setActivePage] = useState("Overview");
  const {
  user,
  authLoading,
  login,
  logout,
} = useAuth();
const { handleExportCSV, handleExportPDF } = useReportExport();
  const [openCustomerForm, setOpenCustomerForm] = useState(false);
  const [openOrderForm, setOpenOrderForm] = useState(false);
  const [search, setSearch] = useState("");
  const {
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
} = useDashboard();

  const [mobileMenu, setMobileMenu] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [newestFirst, setNewestFirst] = useState(true);
  const [analyticsPeriod, setAnalyticsPeriod] = useState("7d");
  const {
  reportDateRange,
  setReportDateRange,
  appliedReportDateRange,
  reportRangeError,
  handleApplyReportRange,
  handleResetReportRange,
  setReportRangeError,
} = useReportFilters();
  const handleCustomerAddFormOpened = useCallback(() => {
    setOpenCustomerForm(false);
  }, []);

  const handleOrderAddFormOpened = useCallback(() => {
    setOpenOrderForm(false);
  }, []);
  // FETCH DASHBOARD DATA FROM MONGODB
  function handleLogin(result) {
  login(result);
  setDashboardLoading(true);
  setDashboardError("");
  setActivePage("Overview");
}
function handleLogout() {
  logout();
  resetDashboard();

  setActivePage("Overview");
  setMobileMenu(false);
  setNotificationOpen(false);
}
  // LOAD DASHBOARD DATA ONLY AFTER A VALID LOGIN
  useEffect(() => {
    if (!user) return undefined;

    const timer = setTimeout(() => {
      refreshDashboardData();
    }, 0);

    return () => clearTimeout(timer);
  }, [refreshDashboardData, user]);

  const filteredCustomers = calculateFilteredCustomers(
  customers,
  search,
  newestFirst
);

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
  const {
  totalOrders,
  pendingOrders,
  inProgressOrders,
  readyOrders,
  deliveredOrders,
  deliveredPercentage,
  activePercentage,
  pendingPercentage,
} = calculateOrderMetrics(orders);

  // ORDER VALUE ANALYTICS

  const {
  weeklyRevenue,
  maxRevenue,
  selectedPeriodTotal,
} = calculateRevenueAnalytics(orders, analyticsPeriod);
  
  // SVG CHART COORDINATES

  const {
  chartPoints,
  
  chartCompleteLinePath,
  chartAreaPath,
  chartLabelIndexes,
} = calculateRevenueChart(weeklyRevenue, analyticsPeriod);

  // RECENT ORDERS

  const recentOrders = calculateRecentOrders(orders);

  

  // DELIVERY DATE METRICS

const {
  today,
  upcomingDeliveries,
  overdueOrders,
  nearDueOrders,
} = calculateDeliveryDateMetrics(orders);


  // PHASE 5.4 — CUSTOM DATE-RANGE REPORTS

const {
  reportStartDate,
  reportEndDate,
  reportOrders,
  reportCustomers,
  reportMeasurements,
} = calculateReportDateFilters(
  orders,
  customers,
  measurements,
  appliedReportDateRange
);

  
const {
  reportTotalOrders,
  reportTotalOrderValue,
  reportPendingOrders,
  reportInProgressOrders,
  reportReadyOrders,
  reportDeliveredOrders,
  reportPendingMeasurements,
} = calculateReportSummary(reportOrders, reportMeasurements);


const {
  monthlyReports,
  highestMonthlyValue,
  highestCustomerGrowth,
} = calculateMonthlyReports(
  reportOrders,
  reportCustomers,
  reportStartDate,
  reportEndDate
);


  // CUSTOMER GROWTH

  const totalNewCustomers = reportCustomers.length;

  // PHASE 9 — ADVANCED KPI CALCULATIONS

const {
  currentMonthOrders,
  
  currentMonthOrderValue,
  
  averageOrderValue,
  currentMonthNewCustomers,
  
  orderValueChange,
  orderCountChange,
  customerGrowthChange,
  orderValueTrend,
  orderCountTrend,
  customerGrowthTrend,
} = calculateMonthlyKPIs(
  orders,
  customers,
  totalOrders,
  totalOrderValue
);


  
  // CUSTOMER RETENTION ANALYTICS

  const {
  returningCustomers,
  oneTimeCustomers,
  repeatCustomerRate,
  repeatCustomerInsights,
} = calculateCustomerRetention(orders, customers);
  

  
  // GARMENT PERFORMANCE

const {
  garmentPerformance,
  mostPopularGarment,
  highestValueGarment,
} = calculateGarmentPerformance(reportOrders);

 // DELIVERY PERFORMANCE

const {
  deliveryPerformance,
  deliveryCompletionRate,
} = calculateDeliveryPerformance(
  reportOrders,
  reportDeliveredOrders,
  reportTotalOrders,
  today
);
     

  // ORDER STATUS PERFORMANCE

const orderStatusPerformance = calculateReportOrderStatus(
  reportPendingOrders,
  reportInProgressOrders,
  reportReadyOrders,
  reportDeliveredOrders
);

// AUTOMATIC BUSINESS INSIGHTS FOR THE SELECTED PERIOD

const businessInsights = calculateBusinessInsights({
  reportTotalOrders,
  reportTotalOrderValue,
  mostPopularGarment,
  highestValueGarment,
  deliveryPerformance,
  reportPendingMeasurements,
  formatINR,
});

const notifications = calculateDashboardNotifications(
  pendingMeasurements,
  overdueOrders,
  nearDueOrders
);

const {
  greeting,
  formattedDate,
  formattedDay,
} = getDashboardGreeting();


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
      
<AppSidebar
  user={user}
  activePage={activePage}
  pendingMeasurements={pendingMeasurements}
  mobileMenu={mobileMenu}
  setMobileMenu={setMobileMenu}
  onNavigate={handleNavigation}
  onLogout={handleLogout}
/>


      <main className="main-content">
<AppHeader
  activePage={activePage}
  formattedDate={formattedDate}
  notificationOpen={notificationOpen}
  setNotificationOpen={setNotificationOpen}
  notifications={notifications}
  handleNavigation={handleNavigation}
  setMobileMenu={setMobileMenu}
  user={user}
/>

        <div className="page-content">
<WelcomeSection
  formattedDay={formattedDay}
  greeting={greeting}
  user={user}
  activePage={activePage}
  setOpenOrderForm={setOpenOrderForm}
  setOpenCustomerForm={setOpenCustomerForm}
  handleNavigation={handleNavigation}
/>

<DashboardStatus
  activePage={activePage}
  dashboardLoading={dashboardLoading}
  dashboardError={dashboardError}
  lastUpdated={lastUpdated}
  setDashboardLoading={setDashboardLoading}
  refreshDashboardData={refreshDashboardData}
/>

          {activePage === "Overview" ? (
            <>
       
              <DashboardStats
  totalCustomers={totalCustomers}
  currentMonthOrderValue={currentMonthOrderValue}
  orderValueChange={orderValueChange}
  orderValueTrend={orderValueTrend}
  currentMonthOrders={currentMonthOrders}
  orderCountChange={orderCountChange}
  orderCountTrend={orderCountTrend}
  averageOrderValue={averageOrderValue}
  currentMonthNewCustomers={currentMonthNewCustomers}
  customerGrowthChange={customerGrowthChange}
  customerGrowthTrend={customerGrowthTrend}
  returningCustomers={returningCustomers}
  oneTimeCustomers={oneTimeCustomers}
  repeatCustomerRate={repeatCustomerRate}
  approvedMeasurements={approvedMeasurements}
  pendingMeasurements={pendingMeasurements}
  totalOrderValue={totalOrderValue}
/>
<section className="middle-grid">
<RevenueChart
  analyticsPeriod={analyticsPeriod}
  setAnalyticsPeriod={setAnalyticsPeriod}
  selectedPeriodTotal={selectedPeriodTotal}
  maxRevenue={maxRevenue}
  chartAreaPath={chartAreaPath}
  chartCompleteLinePath={chartCompleteLinePath}
  chartPoints={chartPoints}
  chartLabelIndexes={chartLabelIndexes}
/>

 <OrderSummary
  totalOrders={totalOrders}
  deliveredPercentage={deliveredPercentage}
  activePercentage={activePercentage}
  pendingPercentage={pendingPercentage}
  deliveredOrders={deliveredOrders}
  inProgressOrders={inProgressOrders}
  readyOrders={readyOrders}
  pendingOrders={pendingOrders}
/>
              </section>
<RecentCustomers
  filteredCustomers={filteredCustomers}
  search={search}
  setSearch={setSearch}
  newestFirst={newestFirst}
  setNewestFirst={setNewestFirst}
  handleNavigation={handleNavigation}
  measurements={measurements}
  customers={customers}
/>
<section className="dashboard-lower-grid">
  <RecentOrders
    recentOrders={recentOrders}
    handleNavigation={handleNavigation}
  />
  {/* UPCOMING DELIVERIES */}
<UpcomingDeliveries
  upcomingDeliveries={upcomingDeliveries}
/>
</section>
{/* TOP REPEAT CUSTOMERS */}

<RepeatCustomers
  repeatCustomerInsights={repeatCustomerInsights}
/>

              {/* PHASE 5.2 — REPORTS & BUSINESS INSIGHTS */}

              <section className="reports-section">
<ReportControls
  handleExportCSV={() =>
  handleExportCSV({
    monthlyReports,
    garmentPerformance,
    deliveryPerformance,
    reportOrders,
    businessInsights,
    appliedReportDateRange,
  })
}
handleExportPDF={() =>
  handleExportPDF({
    reportOrders,
    reportCustomers,
    monthlyReports,
    businessInsights,
    appliedReportDateRange,
  })
}
  appliedReportDateRange={appliedReportDateRange}
  reportDateRange={reportDateRange}
  setReportDateRange={setReportDateRange}
  handleApplyReportRange={handleApplyReportRange}
  handleResetReportRange={handleResetReportRange}
  reportRangeError={reportRangeError}
  setReportRangeError={setReportRangeError}
/>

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
                  

<MonthlyReportCharts
  monthlyReports={monthlyReports}
  highestMonthlyValue={highestMonthlyValue}
  highestCustomerGrowth={highestCustomerGrowth}
  totalNewCustomers={totalNewCustomers}
/>

                  {/* DELIVERY PERFORMANCE */}
                  <ReportPerformance
  deliveryCompletionRate={deliveryCompletionRate}
  deliveryPerformance={deliveryPerformance}
  garmentPerformance={garmentPerformance}
  orderStatusPerformance={orderStatusPerformance}
/>

                </div>

                {/* BUSINESS INSIGHTS */}
<BusinessInsights
  businessInsights={businessInsights}
/>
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
) : activePage === "Garment Templates" && user.role === "admin" ? (
  <GarmentTemplates />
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
export default App;
