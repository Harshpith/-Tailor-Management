import { ArrowUpRight, ReceiptText } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import StatusBadge from "../components/StatusBadge";
import { formatINR } from "../utils/currencyUtils";

function RecentOrders({ recentOrders, handleNavigation }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="panel dashboard-list-panel recent-orders-panel">
      <div className="panel-heading recent-orders-heading">
        <div>
          <span className="panel-kicker">ORDER MANAGEMENT</span>
          <h3>Recent Orders</h3>
          <p>Your latest five orders.</p>
        </div>

        <button
          className="secondary-button recent-orders-link"
          type="button"
          onClick={() => handleNavigation("Orders")}
        >
          View orders
          <ArrowUpRight size={16} />
        </button>
      </div>

      <div className="dashboard-list recent-orders-list">
        {recentOrders.length > 0 ? (
          recentOrders.map((order, index) => (
            <motion.div
              className="dashboard-list-item recent-order-item"
              key={order._id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 9 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.32,
                delay: shouldReduceMotion ? 0 : index * 0.055,
              }}
            >
              <div className="recent-order-leading" aria-hidden="true">
                <ReceiptText size={17} strokeWidth={1.7} />
              </div>

              <div className="dashboard-list-info recent-order-info">
                <strong>{order.orderNumber || "Order"}</strong>
                <span>{order.customer?.name || "Unknown customer"}</span>
              </div>

              <div className="dashboard-list-meta recent-order-meta">
                <strong>
                  {formatINR(
                    Number(order.price || 0) * Number(order.quantity || 0)
                  )}
                </strong>
                <StatusBadge status={order.status} />
              </div>
            </motion.div>
          ))
        ) : (
          <div className="empty-state recent-orders-empty">
            <span className="recent-orders-empty-icon" aria-hidden="true">
              <ReceiptText size={21} />
            </span>
            <strong>No recent orders</strong>
            <span>New orders will appear here when they are created.</span>
          </div>
        )}
      </div>
    </section>
  );
}

export default RecentOrders;
