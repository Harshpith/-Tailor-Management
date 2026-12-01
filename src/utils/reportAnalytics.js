
export function calculateMonthlyReports(
  reportOrders,
  reportCustomers,
  reportStartDate,
  reportEndDate
) {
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

  return {
    monthlyReports,
    highestMonthlyValue,
    highestCustomerGrowth,
  };
}


export function calculateGarmentPerformance(reportOrders) {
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

  return {
    garmentPerformance,
    mostPopularGarment,
    highestValueGarment,
  };
}


export function calculateDeliveryPerformance(
  reportOrders,
  reportDeliveredOrders,
  reportTotalOrders,
  today
) {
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

  return {
    deliveryPerformance,
    deliveryCompletionRate,
  };
}



export function calculateReportOrderStatus(
  reportPendingOrders,
  reportInProgressOrders,
  reportReadyOrders,
  reportDeliveredOrders
) {
  return [
    { label: "Pending", count: reportPendingOrders },
    { label: "In Progress", count: reportInProgressOrders },
    { label: "Ready", count: reportReadyOrders },
    { label: "Delivered", count: reportDeliveredOrders },
  ];
}


export function calculateBusinessInsights({
  reportTotalOrders,
  reportTotalOrderValue,
  mostPopularGarment,
  highestValueGarment,
  deliveryPerformance,
  reportPendingMeasurements,
  formatINR,
}) {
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

  return businessInsights;
}

// REPORT DATE-RANGE FILTERING

export function calculateReportDateFilters(
  orders,
  customers,
  measurements,
  appliedReportDateRange
) {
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

  return {
    reportStartDate,
    reportEndDate,
    reportOrders,
    reportCustomers,
    reportMeasurements,
  };
}

// GENERATE BUSINESS REPORT CSV

export function generateBusinessReportCSV({
  monthlyReports,
  garmentPerformance,
  deliveryPerformance,
  reportOrders,
  businessInsights,
  appliedReportDateRange,
}) {
  const csvRows = [
    ["THREAD & NEEDLE - BUSINESS REPORT"],
    ["Generated on", new Date().toLocaleDateString("en-IN")],
    [
      "Report period",
      appliedReportDateRange.startDate,
      "to",
      appliedReportDateRange.endDate,
    ],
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

  return (
    "\uFEFF" +
    csvRows
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n")
  );
}

export function calculateReportSummary(reportOrders, reportMeasurements) {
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

  return {
    reportTotalOrders,
    reportTotalOrderValue,
    reportPendingOrders,
    reportInProgressOrders,
    reportReadyOrders,
    reportDeliveredOrders,
    reportPendingMeasurements,
  };
}
