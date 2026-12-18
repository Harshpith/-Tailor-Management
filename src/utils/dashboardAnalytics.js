
export function calculateCustomerRetention(orders, customers) {
  const customerOrderSummary = orders.reduce((summary, order) => {
    const customerId = String(
      order.customer?._id || order.customer || ""
    );

    if (!customerId) return summary;

    const customerDetails = customers.find(
      (customer) => String(customer._id) === customerId
    );

    if (!summary[customerId]) {
      summary[customerId] = {
        customerId,
        name:
          order.customer?.name ||
          customerDetails?.name ||
          "Unknown customer",
        phone:
          order.customer?.phone ||
          customerDetails?.phone ||
          "—",
        orderCount: 0,
        totalSpent: 0,
      };
    }

    summary[customerId].orderCount += 1;

    summary[customerId].totalSpent +=
      Number(order.price || 0) *
      Number(order.quantity || 0);

    return summary;
  }, {});

  const customersWithOrders = Object.values(customerOrderSummary);

  const totalCustomersWithOrders = customersWithOrders.length;

  const returningCustomers = customersWithOrders.filter(
    (customer) => customer.orderCount > 1
  ).length;

  const oneTimeCustomers = customersWithOrders.filter(
    (customer) => customer.orderCount === 1
  ).length;

  const repeatCustomerRate =
    totalCustomersWithOrders > 0
      ? Math.round(
          (returningCustomers / totalCustomersWithOrders) * 100
        )
      : 0;

  const repeatCustomerInsights = customersWithOrders
    .filter((customer) => customer.orderCount > 1)
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, 5);

  return {
    customersWithOrders,
    totalCustomersWithOrders,
    returningCustomers,
    oneTimeCustomers,
    repeatCustomerRate,
    repeatCustomerInsights,
  };
}

export function calculateOrderMetrics(orders) {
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

  return {
    totalOrders,
    pendingOrders,
    inProgressOrders,
    readyOrders,
    deliveredOrders,
    deliveredPercentage,
    activePercentage,
    pendingPercentage,
  };
}

export function calculateRevenueAnalytics(orders, analyticsPeriod) {
  const analyticsConfig = {
    "7d": { count: 7, type: "day" },
    "30d": { count: 30, type: "day" },
    "12m": { count: 12, type: "month" },
  };

  const selectedAnalytics =
    analyticsConfig[analyticsPeriod] || analyticsConfig["7d"];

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

  return {
    weeklyRevenue,
    maxRevenue,
    selectedPeriodTotal,
  };
}


export function calculateRevenueChart(weeklyRevenue, analyticsPeriod) {
  const maxRevenue = Math.max(
    ...weeklyRevenue.map((item) => item.amount),
    1
  );

  const chartPoints = weeklyRevenue.map((item, index) => ({
    ...item,
    x: 65 + (index * 620) / Math.max(weeklyRevenue.length - 1, 1),
    y: 185 - (item.amount / maxRevenue) * 150,
  }));

  // Create a smooth curve without changing the actual data points.
  const createSmoothPath = (points) => {
    if (!points.length) return "";

    if (points.length === 1) {
      return `M ${points[0].x} ${points[0].y}`;
    }

    let path = `M ${points[0].x} ${points[0].y}`;

    for (let index = 0; index < points.length - 1; index++) {
      const previous = points[Math.max(0, index - 1)];
      const current = points[index];
      const next = points[index + 1];
      const following =
        points[Math.min(points.length - 1, index + 2)];

      const control1X =
        current.x + (next.x - previous.x) / 6;

      let control1Y =
        current.y + (next.y - previous.y) / 6;

      const control2X =
        next.x - (following.x - current.x) / 6;

      let control2Y =
        next.y - (following.y - current.y) / 6;

      // Keep the curve between the two actual data values.
      const minY = Math.min(current.y, next.y);
      const maxY = Math.max(current.y, next.y);

      control1Y = Math.max(minY, Math.min(maxY, control1Y));
      control2Y = Math.max(minY, Math.min(maxY, control2Y));

      path += ` C ${control1X} ${control1Y}, ${control2X} ${control2Y}, ${next.x} ${next.y}`;
    }

    return path;
  };

  const chartCompleteLinePath = createSmoothPath(chartPoints);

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

  return {
    chartPoints,
    chartLinePath: chartCompleteLinePath,
    chartCompleteLinePath,
    chartAreaPath,
    chartLabelIndexes,
  };
}


export function calculateMonthlyKPIs(
  orders,
  customers,
  totalOrderValue,
  totalOrders,
  currentDate = new Date()
) {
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

  const currentMonthOrders = orders.filter(
    (order) =>
      String(order.orderDate || "").slice(0, 7) === currentMonthKey
  );

  const previousMonthOrders = orders.filter(
    (order) =>
      String(order.orderDate || "").slice(0, 7) === previousMonthKey
  );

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

  const averageOrderValue =
    totalOrders > 0 ? totalOrderValue / totalOrders : 0;

  const currentMonthNewCustomers = customers.filter(
    (customer) =>
      String(customer.createdAt || "").slice(0, 7) === currentMonthKey
  ).length;

  const previousMonthNewCustomers = customers.filter(
    (customer) =>
      String(customer.createdAt || "").slice(0, 7) === previousMonthKey
  ).length;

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

  return {
    currentMonthOrders,
    previousMonthOrders,
    currentMonthOrderValue,
    previousMonthOrderValue,
    averageOrderValue,
    currentMonthNewCustomers,
    previousMonthNewCustomers,
    orderValueChange,
    orderCountChange,
    customerGrowthChange,
    orderValueTrend,
    orderCountTrend,
    customerGrowthTrend,
  };
}


export function calculateDashboardNotifications(
  pendingMeasurements,
  overdueOrders,
  nearDueOrders
) {
  return [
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
}


export function calculateDeliveryDateMetrics(orders) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const threeDaysLater = new Date(today);
  threeDaysLater.setDate(today.getDate() + 3);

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

  return {
    today,
    upcomingDeliveries,
    overdueOrders,
    nearDueOrders,
  };
}

// RECENT ORDERS

export function calculateRecentOrders(orders) {
  return [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt || b.orderDate) -
        new Date(a.createdAt || a.orderDate)
    )
    .slice(0, 5);
}
// CUSTOMER SEARCH AND SORTING

export function calculateFilteredCustomers(customers, search, newestFirst) {
  const searchValue = search.toLowerCase();

  return customers
    .filter((customer) => {
      return (
        (customer.name || "").toLowerCase().includes(searchValue) ||
        (customer.phone || "").includes(searchValue) ||
        (customer._id || "").toLowerCase().includes(searchValue)
      );
    })
    .sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();

      return newestFirst ? dateB - dateA : dateA - dateB;
    });
}
