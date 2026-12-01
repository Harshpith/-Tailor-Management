
import { formatINR } from "../utils/currencyUtils";

function RevenueChart({
  analyticsPeriod,
  setAnalyticsPeriod,
  selectedPeriodTotal,
  maxRevenue,
  chartAreaPath,
  chartCompleteLinePath,
  chartPoints,
  chartLabelIndexes,
}) {
  return (
    <div className="panel revenue-panel">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">
            ORDER VALUE OVERVIEW
          </span>
          <h3>Order Value Overview</h3>
        </div>

        <select
          className="period-button period-select"
          value={analyticsPeriod}
          onChange={(event) =>
            setAnalyticsPeriod(event.target.value)
          }
        >
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="12m">Last 12 months</option>
        </select>
      </div>

      <div className="revenue-total">
        <h2>{formatINR(selectedPeriodTotal)}</h2>
        <span className="positive-change">
          Order value in selected period
        </span>
      </div>

      <div className="analytics-chart">
        <svg
          className="analytics-svg"
          viewBox="0 0 700 230"
          preserveAspectRatio="none"
          role="img"
          aria-label="Order value trend chart"
        >
          <defs>
            <linearGradient
              id="analyticsAreaGradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="#92734f"
                stopOpacity="0.28"
              />
              <stop
                offset="100%"
                stopColor="#92734f"
                stopOpacity="0.02"
              />
            </linearGradient>
          </defs>

          {[35, 72, 109, 146, 185].map((y, index) => (
            <g key={y}>
              <line
                x1="58"
                y1={y}
                x2="690"
                y2={y}
                stroke="#eeeae2"
                strokeDasharray="4 5"
              />

              <text
                x="50"
                y={y + 3}
                textAnchor="end"
                fill="#aaa79c"
                fontSize="10"
              >
                {formatINR(maxRevenue * (1 - index * 0.25))}
              </text>
            </g>
          ))}

          {chartAreaPath && (
            <path
              d={chartAreaPath}
              fill="url(#analyticsAreaGradient)"
            />
          )}

          {chartCompleteLinePath && (
            <path
              d={chartCompleteLinePath}
              fill="none"
              stroke="#92734f"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {chartPoints.map((point, index) => (
            <circle
              key={`${point.day}-${index}`}
              cx={point.x}
              cy={point.y}
              r="4"
              fill="#92734f"
              stroke="#fff"
              strokeWidth="2"
            >
              <title>
                {`${point.day}: ${formatINR(point.amount)}`}
              </title>
            </circle>
          ))}

          {chartLabelIndexes.map((index) => {
            const point = chartPoints[index];

            return (
              <text
                key={`chart-label-${index}`}
                x={point.x}
                y="215"
                textAnchor={
                  index === 0
                    ? "start"
                    : index === chartPoints.length - 1
                      ? "end"
                      : "middle"
                }
                fill="#99968c"
                fontSize="10"
              >
                {point.day}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export default RevenueChart;
