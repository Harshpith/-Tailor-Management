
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
  return (
    <div className="panel order-panel">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">
            ORDER SUMMARY
          </span>
          <h3>Order Status</h3>
        </div>

        <ShoppingBag
          size={19}
          className="heading-icon"
        />
      </div>

      <div className="order-total">
        <h2>{totalOrders}</h2>
        <span>Total orders</span>
      </div>

      <div className="progress-track">
        <div
          className="progress-completed"
          style={{ width: `${deliveredPercentage}%` }}
        />

        <div
          className="progress-pending"
          style={{ width: `${activePercentage}%` }}
        />

        <div
          className="progress-delivered"
          style={{ width: `${pendingPercentage}%` }}
        />
      </div>

      <div className="order-legend">
        <OrderLegend
          label="Delivered"
          count={deliveredOrders}
          color="brown"
        />

        <OrderLegend
          label="In Progress"
          count={inProgressOrders + readyOrders}
          color="gold"
        />

        <OrderLegend
          label="Pending"
          count={pendingOrders}
          color="gray"
        />
      </div>
    </div>
  );
}

export default OrderSummary;
