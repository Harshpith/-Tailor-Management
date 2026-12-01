
import { CalendarDays, ShoppingBag } from "lucide-react";

function ReportPerformance({
  deliveryCompletionRate,
  deliveryPerformance,
  garmentPerformance,
  orderStatusPerformance,
}) {
  return (
    <>
      {/* DELIVERY PERFORMANCE */}

      <div className="panel report-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">
              DELIVERY TRACKING
            </span>
            <h3>Delivery Performance</h3>
          </div>

          <CalendarDays
            size={20}
            className="heading-icon"
          />
        </div>

        <div className="delivery-rate">
          <strong>{deliveryCompletionRate}%</strong>
          <span>Orders marked as delivered</span>
        </div>

        <div className="delivery-progress-track">
          <div
            className="delivery-progress-fill"
            style={{
              width: `${deliveryCompletionRate}%`,
            }}
          />
        </div>

        <div className="performance-list">
          <div>
            <span>Delivered</span>
            <strong>{deliveryPerformance.delivered}</strong>
          </div>

          <div>
            <span>On schedule / not yet due</span>
            <strong>{deliveryPerformance.onSchedule}</strong>
          </div>

          <div>
            <span>Overdue</span>
            <strong className="overdue-text">
              {deliveryPerformance.overdue}
            </strong>
          </div>

          <div>
            <span>Missing delivery date</span>
            <strong>{deliveryPerformance.withoutDate}</strong>
          </div>
        </div>
      </div>

      {/* ORDER PERFORMANCE */}

      <div className="panel report-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">
              ORDER ANALYSIS
            </span>
            <h3>Order Performance</h3>
          </div>

          <ShoppingBag
            size={20}
            className="heading-icon"
          />
        </div>

        <div className="performance-list garment-list">
          {garmentPerformance.map((item) => (
            <div key={item.garment}>
              <span>{item.garment}</span>
              <strong>{item.count}</strong>
            </div>
          ))}
        </div>

        <div className="report-divider" />

        <span className="panel-kicker">
          ORDER STATUS BREAKDOWN
        </span>

        <div className="performance-list">
          {orderStatusPerformance.map((item) => (
            <div key={item.label}>
              <span>{item.label}</span>
              <strong>{item.count}</strong>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default ReportPerformance;
