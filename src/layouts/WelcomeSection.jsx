
import { Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

function WelcomeSection({
  formattedDay,
  greeting,
  user,
  activePage,
  setOpenOrderForm,
  setOpenCustomerForm,
  handleNavigation,
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.section
      className="welcome-section"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.4,
        ease: "easeOut",
      }}
    >
      <div className="welcome-copy">
        <span className="eyebrow">{formattedDay}</span>

        <h1 className="greeting-title">
          {greeting}, {user.name || "there"}
        </h1>

        <p>
          {activePage === "Overview"
            ? "Here is what's happening in your tailoring business today."
            : `Manage your ${activePage.toLowerCase()} records here.`}
        </p>
      </div>

      <div className="welcome-actions">
        <button
          className="secondary-button"
          onClick={() => {
            setOpenOrderForm(true);
            handleNavigation("Orders");
          }}
        >
          <Plus size={18} />
          New Order
        </button>

        <button
          className="primary-button"
          onClick={() => {
            setOpenCustomerForm(true);
            handleNavigation("Customers");
          }}
        >
          <Plus size={18} />
          Add Customer
        </button>
      </div>
    </motion.section>
  );
}

export default WelcomeSection;
