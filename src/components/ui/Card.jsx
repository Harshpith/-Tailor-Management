
import { motion } from "motion/react";

function Card({
  children,
  className = "",
  padding = "md",
  interactive = false,
  ...props
}) {
  const Component = interactive ? motion.div : "div";

  const motionProps = interactive
    ? {
        whileHover: { y: -2 },
        transition: { duration: 0.18, ease: "easeOut" },
      }
    : {};

  return (
    <Component
      className={`ui-card ui-card-${padding} ${className}`}
      {...motionProps}
      {...props}
    >
      {children}
    </Component>
  );
}

export default Card;
