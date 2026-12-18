
import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  CircleAlert,
} from "lucide-react";

function StatCard({
  title,
  value,
  change,
  description,
  icon: Icon,
  trend,
  countValue,
  formatValue = (number) => Math.round(number).toLocaleString("en-IN"),
  animationDelay = 0,
}) {
  const shouldReduceMotion = useReducedMotion();
  const [animatedValue, setAnimatedValue] = useState(
    typeof countValue === "number" && shouldReduceMotion ? countValue : 0,
  );

  useEffect(() => {
    if (typeof countValue !== "number" || !Number.isFinite(countValue)) return;

    if (shouldReduceMotion) return;

    const controls = animate(0, countValue, {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setAnimatedValue(latest),
    });

    return () => controls.stop();
  }, [countValue, shouldReduceMotion]);

  const displayedValue =
    typeof countValue === "number" && Number.isFinite(countValue)
      ? formatValue(shouldReduceMotion ? countValue : animatedValue)
      : value;

  const trendClass =
    trend === "up"
      ? "positive-change"
      : trend === "down"
        ? "negative-change"
        : "neutral-change";

  const TrendIcon =
    trend === "up"
      ? ArrowUpRight
      : trend === "down"
        ? ArrowDownRight
        : CircleAlert;

  return (
    <motion.div
      className="stat-card"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.35,
        delay: shouldReduceMotion ? 0 : animationDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <div className="stat-top">
        <span className="stat-title">{title}</span>

        <div className="stat-icon">
          {Icon && <Icon size={19} strokeWidth={1.8} />}
        </div>
      </div>

      <h2 className="stat-value" aria-live="off">{displayedValue}</h2>

      <div className="stat-bottom">
        <span className={trendClass}>
          <TrendIcon size={14} strokeWidth={2} />
          {change}
        </span>

        <span className="stat-description">{description}</span>
      </div>
    </motion.div>
  );
}

export default StatCard;
