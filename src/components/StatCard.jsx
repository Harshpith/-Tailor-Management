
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
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>

        <div className="stat-icon">
          <Icon size={19} />
        </div>
      </div>

      <h2>{value}</h2>

      <div className="stat-bottom">
        <span
          className={
            trend === "up"
              ? "positive-change"
              : trend === "down"
              ? "negative-change"
              : "neutral-change"
          }
        >
          {trend === "up" && <ArrowUpRight size={14} />}
          {trend === "down" && <ArrowDownRight size={14} />}
          {trend === "neutral" && <CircleAlert size={14} />}

          {change}
        </span>

        <span>{description}</span>
      </div>
    </div>
  );
}

export default StatCard;
