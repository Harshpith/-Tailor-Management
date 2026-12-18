
function OrderLegend({ label, count, color, percentage }) {
  return (
    <div className="legend-item">
      <div className="legend-label">
        <span className={`legend-dot ${color}`} />
        <span>{label}</span>
      </div>

      <div className="legend-values">
        <span className="legend-percentage">{percentage}</span>
        <strong>{count}</strong>
      </div>
    </div>
  );
}

export default OrderLegend;
