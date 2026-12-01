
import { ArrowUpRight } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { formatINR } from "../utils/currencyUtils";

function RecentOrders({ recentOrders, handleNavigation }) {
  return (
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
                  {order.customer?.name || "Unknown customer"}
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
  );
}

export default RecentOrders;

