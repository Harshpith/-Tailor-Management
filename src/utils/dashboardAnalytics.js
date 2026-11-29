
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
