import StatCard from "../components/StatCard";
import {
  Users,
  IndianRupee,
  ShoppingBag,
  Activity,
  CheckCircle2,
  Clock,
} from "lucide-react";

import { formatINR } from "../utils/currencyUtils";

function DashboardStats({
  totalCustomers,
  currentMonthOrderValue,
  orderValueChange,
  orderValueTrend,
    orderCountChange,
  orderCountTrend,
  currentMonthOrders,
  averageOrderValue,
  currentMonthNewCustomers,
  customerGrowthChange,
  customerGrowthTrend,
  returningCustomers,
  oneTimeCustomers,
  repeatCustomerRate,
  approvedMeasurements,
  pendingMeasurements,
  totalOrderValue,
}) {
  return (
    <section className="stats-grid">
      <StatCard
        title="Total Customers"
        value={totalCustomers}
        change="Live data"
        description="Registered customers"
        icon={Users}
        trend="up"
        countValue={totalCustomers}
        animationDelay={0}
      />

      <StatCard
        title="This Month's Order Value"
        value={formatINR(currentMonthOrderValue)}
        change={orderValueChange}
        description="Compared with last month"
        icon={IndianRupee}
        trend={orderValueTrend}
        countValue={currentMonthOrderValue}
        formatValue={formatINR}
        animationDelay={0.035}
      />

      <StatCard
        title="Orders This Month"
        value={currentMonthOrders.length}
        change={orderCountChange}
        description="Monthly order count"
        icon={ShoppingBag}
        trend={orderCountTrend}
        countValue={currentMonthOrders.length}
        animationDelay={0.07}
      />

      <StatCard
        title="Average Order Value"
        value={formatINR(averageOrderValue)}
        change="All-time average"
        description="Average value per order"
        icon={IndianRupee}
        trend="neutral"
        countValue={averageOrderValue}
        formatValue={formatINR}
        animationDelay={0.105}
      />

      <StatCard
        title="New Customers This Month"
        value={currentMonthNewCustomers}
        change={customerGrowthChange}
        description="Compared with last month"
        icon={Users}
        trend={customerGrowthTrend}
        countValue={currentMonthNewCustomers}
        animationDelay={0.14}
      />

      <StatCard
        title="Returning Customers"
        value={returningCustomers}
        change={`${oneTimeCustomers} one-time customers`}
        description="Customers with multiple orders"
        icon={Users}
        trend="up"
        countValue={returningCustomers}
        animationDelay={0.175}
      />

      <StatCard
        title="Repeat Customer Rate"
        value={`${repeatCustomerRate}%`}
        change="Customer retention"
        description="Percentage of returning customers"
        icon={Activity}
        trend="neutral"
        countValue={repeatCustomerRate}
        formatValue={(number) => `${number.toFixed(1)}%`}
        animationDelay={0.21}
      />

      <StatCard
        title="Approved Measurements"
        value={approvedMeasurements}
        change="Live data"
        description="Successfully verified"
        icon={CheckCircle2}
        trend="up"
        countValue={approvedMeasurements}
        animationDelay={0.245}
      />

      <StatCard
        title="Pending Verification"
        value={pendingMeasurements}
        change="Needs attention"
        description="Awaiting approval"
        icon={Clock}
        trend="neutral"
        countValue={pendingMeasurements}
        animationDelay={0.28}
      />

      <StatCard
        title="Total Order Value"
        value={formatINR(totalOrderValue)}
        change="Live data"
        description="Value of all orders"
        icon={IndianRupee}
        trend="up"
        countValue={totalOrderValue}
        formatValue={formatINR}
        animationDelay={0.315}
      />
    </section>
  );
}

export default DashboardStats;
