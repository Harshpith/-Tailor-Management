
import { Users } from "lucide-react";
import { formatINR } from "../utils/currencyUtils";

function RepeatCustomers({ repeatCustomerInsights }) {
  return (
    <section className="panel repeat-customers-panel">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">
            CUSTOMER LOYALTY
          </span>
          <h3>Top Repeat Customers</h3>
          <p>
            Customers who have placed multiple orders, ranked by
            total spending.
          </p>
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
          No repeat customers yet. Customer loyalty insights will
          appear here after customers place multiple orders.
        </div>
      )}
    </section>
  );
}

export default RepeatCustomers;
