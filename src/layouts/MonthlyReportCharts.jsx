
import { motion, useReducedMotion } from "motion/react";
import { IndianRupee, Users } from "lucide-react";
import { formatINR } from "../utils/currencyUtils";

function MonthlyReportCharts({
  monthlyReports,
  highestMonthlyValue,
  highestCustomerGrowth,
  totalNewCustomers,
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <>
      {/* MONTHLY ORDER VALUE */}

      <div className="panel report-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">
              SELECTED PERIOD
            </span>
            <h3>Monthly Order Value</h3>
          </div>

          <IndianRupee
            size={20}
            className="heading-icon"
          />
        </div>

        <div className="report-chart">
          {monthlyReports.map((month) => (
            <div
              className="report-bar-row"
              key={month.monthKey}
            >
              <span>{month.label}</span>

              <div className="report-bar-track">
                <motion.div
                  key={`order-${month.monthKey}-${month.orderValue}`}
                  className="report-bar"
                  initial={shouldReduceMotion ? false : { width: 0 }}
                  animate={{
                    width: `${highestMonthlyValue > 0 ? (month.orderValue / highestMonthlyValue) * 100 : 0}%`,
                  }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.65,
                    delay: shouldReduceMotion ? 0 : 0.04,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </div>

              <strong>
                {formatINR(month.orderValue)}
              </strong>
            </div>
          ))}
        </div>

        <div className="report-summary">
          <strong>
            {formatINR(
              monthlyReports.reduce(
                (sum, month) => sum + month.orderValue,
                0
              )
            )}
          </strong>
          <span>
            Order value across the selected period
          </span>
        </div>
      </div>

      {/* CUSTOMER GROWTH */}

      <div className="panel report-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">
              CUSTOMER REGISTRATIONS
            </span>
            <h3>Customer Growth</h3>
          </div>

          <Users size={20} className="heading-icon" />
        </div>

        <div className="report-chart">
          {monthlyReports.map((month) => (
            <div
              className="report-bar-row"
              key={month.monthKey}
            >
              <span>{month.label}</span>

              <div className="report-bar-track">
                <motion.div
                  key={`customers-${month.monthKey}-${month.customerCount}`}
                  className="report-bar customer-growth-bar"
                  initial={shouldReduceMotion ? false : { width: 0 }}
                  animate={{
                    width: `${highestCustomerGrowth > 0 ? (month.customerCount / highestCustomerGrowth) * 100 : 0}%`,
                  }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.65,
                    delay: shouldReduceMotion ? 0 : 0.04,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </div>

              <strong>{month.customerCount}</strong>
            </div>
          ))}
        </div>

        <div className="report-summary">
          <strong>{totalNewCustomers}</strong>
          <span>
            New customers registered in the selected period
          </span>
        </div>
      </div>
    </>
  );
}

export default MonthlyReportCharts;
