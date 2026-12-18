
const variants = {
  default: "ui-badge-default",
  success: "ui-badge-success",
  warning: "ui-badge-warning",
  danger: "ui-badge-danger",
  info: "ui-badge-info",
  oxblood: "ui-badge-oxblood",
};

function Badge({
  children,
  variant = "default",
  className = "",
}) {
  const variantClass = variants[variant] || variants.default;

  return (
    <span className={`ui-badge ${variantClass} ${className}`}>
      {children}
    </span>
  );
}

export default Badge;
