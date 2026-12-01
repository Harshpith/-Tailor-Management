
function OrderLegend({ label, count, color }) {
  return (
    <div className="legend-item">
      <div className="legend-label">
        <span className={`legend-dot ${color}`} />
        {label}
      </div>

      <strong>{count}</strong>
    </div>
  );
}

export default OrderLegend;
