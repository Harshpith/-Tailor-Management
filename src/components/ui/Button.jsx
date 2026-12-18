import { motion, useReducedMotion } from "motion/react";

const variants = {
  primary: "ui-button-primary",
  secondary: "ui-button-secondary",
  outline: "ui-button-outline",
  danger: "ui-button-danger",
  ghost: "ui-button-ghost",
  signature: "ui-button-signature",
};

function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  loading = false,
  className = "",
  onClick,
  ...props
}) {
  const shouldReduceMotion = useReducedMotion();
  const sizeClass = `ui-button-${size}`;
  const variantClass = variants[variant] || variants.primary;

  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      whileHover={!shouldReduceMotion && !disabled && !loading ? { y: -1 } : undefined}
      whileTap={!shouldReduceMotion && !disabled && !loading ? { scale: 0.98 } : undefined}
      transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: "easeOut" }}
      className={`ui-button ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading ? "Please wait..." : children}
    </motion.button>
  );
}

export default Button;
