
import { IndianRupee, Users } from "lucide-react";
import { formatINR } from "../utils/currencyUtils";

function MonthlyReportCharts({
  monthlyReports,
  highestMonthlyValue,
  highestCustomerGrowth,
  totalNewCustomers,
}) {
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
                <div
                  className="report-bar"
                  style={{
                    width: `${
                      (month.orderValue / highestMonthlyValue) *
                      100
                    }%`,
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
                <div
                  className="report-bar customer-growth-bar"
                  style={{
                    width: `${
                      (month.customerCount / highestCustomerGrowth) *
                      100
                    }%`,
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
