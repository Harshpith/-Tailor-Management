
import { useEffect, useState } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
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
  const shouldReduceMotion = useReducedMotion();
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [animatedTotal, setAnimatedTotal] = useState(
    shouldReduceMotion ? selectedPeriodTotal : 0,
  );

  useEffect(() => {
    if (shouldReduceMotion) return;

    const controls = animate(0, selectedPeriodTotal, {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setAnimatedTotal(latest),
    });

    return () => controls.stop();
  }, [selectedPeriodTotal, shouldReduceMotion]);

  const hoveredPoint =
    hoveredIndex !== null ? chartPoints[hoveredIndex] : null;

  const handleChartPointerMove = (event) => {
    if (!chartPoints.length) return;

    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;

    const rect = svg.getBoundingClientRect();

    if (!rect.width) return;

    const pointerX =
      ((event.clientX - rect.left) / rect.width) * 700;

    let nearestIndex = 0;
    let nearestDistance = Infinity;

    chartPoints.forEach((point, index) => {
      const distance = Math.abs(point.x - pointerX);

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });

    setHoveredIndex(nearestIndex);
  };

  const tooltipX = hoveredPoint
    ? Math.max(58, Math.min(564, hoveredPoint.x - 63))
    : 0;

  return (
    <motion.div
      className="panel revenue-panel"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.4,
        ease: "easeOut",
      }}
    >
      <div className="panel-heading revenue-heading">
        <div>
          <span className="panel-kicker">
            REVENUE PERFORMANCE
          </span>
          <h3>Order Value Overview</h3>
          <p className="revenue-subtitle">
            Track your business value over time.
          </p>
        </div>

        <div className="revenue-filter">
          <label htmlFor="revenue-period">Period</label>

          <select
            id="revenue-period"
            className="period-button period-select"
            value={analyticsPeriod}
            onChange={(event) => {
              setAnalyticsPeriod(event.target.value);
              setHoveredIndex(null);
            }}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="12m">Last 12 months</option>
          </select>
        </div>
      </div>

      <div className="revenue-total">
        <div>
          <span className="revenue-total-label">
            Total order value
          </span>
          <h2>
            {formatINR(shouldReduceMotion ? selectedPeriodTotal : animatedTotal)}
          </h2>
        </div>

        <span className="revenue-total-caption">
          Selected period
        </span>
      </div>

      <div className="analytics-chart">
        <svg
          className="analytics-svg"
          viewBox="0 0 700 230"
          preserveAspectRatio="none"
          role="img"
          aria-label="Order value trend chart. Move the pointer over the graph to inspect revenue by date."
          onPointerLeave={() => setHoveredIndex(null)}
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
                stopColor="#6b3b45"
                stopOpacity="0.18"
              />
              <stop
                offset="100%"
                stopColor="#6b3b45"
                stopOpacity="0.01"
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
                className="revenue-grid-line"
              />

              <text
                x="50"
                y={y + 3}
                textAnchor="end"
                className="revenue-axis-label"
              >
                {formatINR(maxRevenue * (1 - index * 0.25))}
              </text>
            </g>
          ))}

          {chartAreaPath && (
            <motion.path
              key={`area-${analyticsPeriod}`}
              d={chartAreaPath}
              fill="url(#analyticsAreaGradient)"
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.55,
                ease: "easeOut",
              }}
            />
          )}

          {chartCompleteLinePath && (
            <motion.path
              key={`line-${analyticsPeriod}`}
              d={chartCompleteLinePath}
              fill="none"
              stroke="#6b3b45"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={
                shouldReduceMotion
                  ? false
                  : { pathLength: 0, opacity: 0.6 }
              }
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 1,
                ease: "easeInOut",
              }}
            />
          )}

          {/* Invisible interaction area: no permanent chart dots */}
          <rect
            x="58"
            y="15"
            width="632"
            height="180"
            fill="transparent"
            pointerEvents="all"
            style={{ cursor: "crosshair" }}
            onPointerMove={handleChartPointerMove}
            onPointerDown={handleChartPointerMove}
          />

          {/* Cursor-following guide and tooltip */}
          {hoveredPoint && (
            <motion.g
              pointerEvents="none"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
            >
              <line
                x1={hoveredPoint.x}
                y1="48"
                x2={hoveredPoint.x}
                y2="190"
                stroke="#6b3b45"
                strokeWidth="1.2"
                strokeDasharray="4 5"
                opacity="0.65"
              />

              <rect
                x={tooltipX}
                y="7"
                width="126"
                height="39"
                rx="7"
                fill="#282921"
              />

              <text
                x={tooltipX + 63}
                y="22"
                textAnchor="middle"
                fontSize="10"
                fill="#e5dfd5"
              >
                {hoveredPoint.day}
              </text>

              <text
                x={tooltipX + 63}
                y="37"
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#ffffff"
              >
                {formatINR(hoveredPoint.amount)}
              </text>
            </motion.g>
          )}

          {chartLabelIndexes.map((index) => {
            const point = chartPoints[index];

            if (!point) return null;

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
                className="revenue-axis-label revenue-date-label"
              >
                {point.day}
              </text>
            );
          })}
        </svg>
      </div>
    </motion.div>
  );
}

export default RevenueChart;
