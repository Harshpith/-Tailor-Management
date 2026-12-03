
import {
  LayoutDashboard,
  Users,
  Ruler,
  ClipboardCheck,
  ShoppingBag,
  Shirt,
  Settings,
  Scissors,
  X,
  Activity,
  LogOut,
} from "lucide-react";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Customers", icon: Users },
  { name: "Measurements", icon: Ruler },
  { name: "Verification", icon: ClipboardCheck },
  { name: "Orders", icon: ShoppingBag },
  { name: "Garment Templates", icon: Shirt },
  { name: "Staff Management", icon: Users },
  { name: "Activity Logs", icon: Activity },
];

function AppSidebar({
  user,
  activePage,
  pendingMeasurements,
  mobileMenu,
  setMobileMenu,
  onNavigate,
  onLogout,
}) {
  return (
    <>
      {mobileMenu && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Scissors size={23} />
          </div>

          <div>
            <h2>THREAD & NEEDLE</h2>
            <span>TAILOR MANAGEMENT</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation
            .filter(
              (item) =>
                (item.name !== "Staff Management" &&
                  item.name !== "Activity Logs" &&
                  item.name !== "Garment Templates") ||
                user.role === "admin"
            )
            .map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.name}
                  className={`nav-item ${
                    activePage === item.name ? "active" : ""
                  }`}
                  onClick={() => onNavigate(item.name)}
                >
                  <Icon size={19} />
                  <span>{item.name}</span>

                  {item.name === "Verification" &&
                    pendingMeasurements > 0 && (
                      <span className="nav-count">
                        {pendingMeasurements}
                      </span>
                    )}
                </button>
              );
            })}
        </nav>

        <div className="sidebar-label management-label">
          PREFERENCES
        </div>

        <button
          className={`nav-item ${
            activePage === "Settings" ? "active" : ""
          }`}
          onClick={() => onNavigate("Settings")}
        >
          <Settings size={19} />
          <span>Settings</span>
        </button>

        <div className="sidebar-bottom">
          <div className="tailor-card">
            <div className="tailor-avatar">
              <Scissors size={20} />
            </div>

            <div>
              <strong>{user.name || "User"}</strong>
              <span>
                {user.role === "admin" ? "Administrator" : "Staff"}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="nav-item logout-button"
            onClick={onLogout}
          >
            <LogOut size={19} />
            <span>Log out</span>
          </button>

          <div className="version">VERSION 1.0.0</div>
        </div>
      </aside>
    </>
  );
}

export default AppSidebar;
