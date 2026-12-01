
import { Plus } from "lucide-react";

function WelcomeSection({
  formattedDay,
  greeting,
  user,
  activePage,
  setOpenOrderForm,
  setOpenCustomerForm,
  handleNavigation,
}) {
  return (
    <section className="welcome-section">
      <div>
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
    </section>
  );
}

export default WelcomeSection;
