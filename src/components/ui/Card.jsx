import { motion, useReducedMotion } from "motion/react";

function Card({
  children,
  className = "",
  padding = "md",
  interactive = false,
  ...props
}) {
  const shouldReduceMotion = useReducedMotion();
  const Component = interactive ? motion.div : "div";

  const motionProps = interactive
    ? {
        whileHover: shouldReduceMotion ? undefined : { y: -2 },
        transition: {
          duration: shouldReduceMotion ? 0 : 0.18,
          ease: "easeOut",
        },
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
