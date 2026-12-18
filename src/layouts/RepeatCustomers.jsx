import { Crown, Users } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { formatINR } from "../utils/currencyUtils";

function getInitials(name) {
  return String(name || "Customer")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function RepeatCustomers({ repeatCustomerInsights }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="panel repeat-customers-panel">
      <div className="panel-heading repeat-customers-heading">
        <div>
          <span className="panel-kicker">CUSTOMER LOYALTY</span>
          <h3>Top Repeat Customers</h3>
          <p>
            Your most valuable returning customers, ranked by total spending.
          </p>
        </div>

        <div className="repeat-customers-heading-icon" aria-hidden="true">
          <Users size={19} strokeWidth={1.8} />
        </div>
      </div>

      {repeatCustomerInsights.length > 0 ? (
        <div className="repeat-customers-grid">
          {repeatCustomerInsights.map((customer, index) => (
            <motion.article
              className={`repeat-customer-card${index === 0 ? " repeat-customer-card-top" : ""}`}
              key={customer.customerId}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={shouldReduceMotion ? undefined : { y: -3 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.34,
                delay: shouldReduceMotion ? 0 : index * 0.065,
              }}
            >
              <div className="repeat-customer-card-topline">
                <span className="repeat-customer-rank">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {index === 0 && (
                  <span className="repeat-customer-leader-label">
                    <Crown size={12} /> Top customer
                  </span>
                )}
              </div>

              <div className="repeat-customer-identity">
                <div className="repeat-customer-avatar" aria-hidden="true">
                  {getInitials(customer.name)}
                </div>
                <div className="repeat-customer-name">
                  <strong>{customer.name}</strong>
                  <span>{customer.phone || "Contact not available"}</span>
                </div>
              </div>

              <div className="repeat-customer-card-metrics">
                <div>
                  <span className="repeat-customer-metric-label">
                    Orders placed
                  </span>
                  <strong>{customer.orderCount}</strong>
                </div>
                <div className="repeat-customer-spend">
                  <span className="repeat-customer-metric-label">
                    Total spent
                  </span>
                  <strong>{formatINR(customer.totalSpent)}</strong>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      ) : (
        <div className="empty-state repeat-customers-empty">
          <span className="repeat-customers-empty-icon" aria-hidden="true">
            <Users size={22} />
          </span>
          <strong>Your customer loyalty story starts here</strong>
          <span>
            Customers will appear once they have placed more than one order.
          </span>
        </div>
      )}
    </section>
  );
}

export default RepeatCustomers;
