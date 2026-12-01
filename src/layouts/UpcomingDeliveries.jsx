
import { Clock } from "lucide-react";

function UpcomingDeliveries({ upcomingDeliveries }) {
  return (
    <div className="panel dashboard-list-panel">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">
            DELIVERY SCHEDULE
          </span>
          <h3>Upcoming Deliveries</h3>
          <p>Track pending customer deliveries.</p>
        </div>

        <Clock size={20} className="heading-icon" />
      </div>

      <div className="dashboard-list">
        {upcomingDeliveries.length > 0 ? (
          upcomingDeliveries.map((order) => {
            const deliveryDate = new Date(order.deliveryDate);
            const deliveryDay = new Date();
            deliveryDay.setHours(0, 0, 0, 0);

            const isOverdue = deliveryDate < deliveryDay;

            return (
              <div
                className="dashboard-list-item"
                key={order._id}
              >
                <div className="dashboard-list-info">
                  <strong>
                    {order.customer?.name || "Unknown customer"}
                  </strong>
                  <span>
                    {order.orderNumber || "Order"}
                  </span>
                </div>

                <div className="dashboard-list-meta">
                  <strong
                    className={isOverdue ? "overdue-text" : ""}
                  >
                    {deliveryDate.toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </strong>

                  <span
                    className={
                      isOverdue
                        ? "overdue-label"
                        : "delivery-label"
                    }
                  >
                    {isOverdue ? "Overdue" : "Scheduled"}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty-state">
            No upcoming deliveries.
          </div>
        )}
      </div>
    </div>
  );
}

export default UpcomingDeliveries;
