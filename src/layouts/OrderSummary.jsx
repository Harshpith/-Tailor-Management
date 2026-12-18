import { useEffect, useState } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
import { ShoppingBag } from "lucide-react";
import OrderLegend from "../components/OrderLegend";

function OrderSummary({
  totalOrders,
  deliveredPercentage,
  activePercentage,
  pendingPercentage,
  deliveredOrders,
  inProgressOrders,
  readyOrders,
  pendingOrders,
}) {
  const shouldReduceMotion = useReducedMotion();
  const [animatedOrderTotal, setAnimatedOrderTotal] = useState(
    shouldReduceMotion ? totalOrders : 0,
  );

  useEffect(() => {
    if (shouldReduceMotion) return;

    const controls = animate(0, totalOrders, {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setAnimatedOrderTotal(Math.round(latest)),
    });

    return () => controls.stop();
  }, [totalOrders, shouldReduceMotion]);

  const statuses = [
    { label: "Delivered", count: deliveredOrders, color: "brown" },
    {
      label: "In Progress",
      count: inProgressOrders + readyOrders,
      color: "gold",
    },
    { label: "Pending", count: pendingOrders, color: "gray" },
  ];

  const progressSegments = [
    { className: "progress-completed", value: deliveredPercentage },
    { className: "progress-pending", value: activePercentage },
    { className: "progress-delivered", value: pendingPercentage },
  ];

  return (
    <motion.div
      className="panel order-panel"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.42, delay: 0.06 }}
    >
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">ORDER SUMMARY</span>
          <h3>Order Status</h3>
          <p className="order-summary-subtitle">
            An overview of your order progress.
          </p>
        </div>

        <div className="order-heading-icon" aria-hidden="true">
          <ShoppingBag size={19} strokeWidth={1.8} />
        </div>
      </div>

      <div className="order-total">
        <h2>
          {(shouldReduceMotion ? totalOrders : animatedOrderTotal).toLocaleString("en-IN")}
        </h2>
        <span>Total orders</span>
      </div>

      <div
        className="progress-track"
        role="img"
        aria-label={`${deliveredOrders} delivered, ${inProgressOrders + readyOrders} in progress, ${pendingOrders} pending`}
      >
        {progressSegments.map((segment) => (
          <motion.div
            key={segment.className}
            className={segment.className}
            initial={shouldReduceMotion ? false : { width: 0 }}
            animate={{ width: `${Math.max(0, segment.value)}%` }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.65,
              ease: "easeOut",
            }}
          />
        ))}
      </div>

      <div className="order-legend">
        {statuses.map((status, index) => {
          const percentage =
            totalOrders > 0
              ? ((status.count / totalOrders) * 100).toFixed(1)
              : "0.0";

          return (
            <motion.div
              key={status.label}
              initial={shouldReduceMotion ? false : { opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.3,
                delay: shouldReduceMotion ? 0 : 0.12 + index * 0.07,
              }}
            >
              <OrderLegend
                label={status.label}
                count={status.count}
                color={status.color}
                percentage={`${percentage}%`}
              />
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

export default OrderSummary;
