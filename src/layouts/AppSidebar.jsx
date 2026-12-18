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
import "./Appshell.css";

const workspaceNavigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Customers", icon: Users },
  { name: "Measurements", icon: Ruler },
  { name: "Verification", icon: ClipboardCheck },
  { name: "Orders", icon: ShoppingBag },
];

const administrationNavigation = [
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
  const isAdmin = user?.role === "admin";

  const navigate = (page) => {
    onNavigate(page);
    setMobileMenu(false);
  };

  const renderNavigationItem = (item) => {
    const Icon = item.icon;
    const isActive = activePage === item.name;

    return (
      <button
        key={item.name}
        type="button"
        className={`nav-item ${isActive ? "active" : ""}`}
        onClick={() => navigate(item.name)}
        aria-current={isActive ? "page" : undefined}
      >
        <span className="nav-item-icon"><Icon size={18} strokeWidth={1.8} /></span>
        <span className="nav-item-label">{item.name}</span>
        {item.name === "Verification" && pendingMeasurements > 0 && (
          <span className="nav-count" aria-label={`${pendingMeasurements} pending measurements`}>
            {pendingMeasurements > 99 ? "99+" : pendingMeasurements}
          </span>
        )}
        {isActive && <span className="nav-active-indicator" aria-hidden="true" />}
      </button>
    );
  };

  return (
    <>
      {mobileMenu && (
        <button
          type="button"
          className="mobile-overlay"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <aside
        className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}
        aria-label="Main navigation"
      >
        <div className="brand">
          <div className="brand-icon"><Scissors size={21} strokeWidth={1.8} /></div>
          <div className="brand-copy">
            <h2>THREAD & NEEDLE</h2>
            <span>ATELIER WORKSPACE</span>
          </div>
          <button
            type="button"
            className="mobile-close"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenu(false)}
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-context">
          <span className="sidebar-context-mark" />
          <span>YOUR WORKSPACE</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="navigation">
          {workspaceNavigation.map(renderNavigationItem)}
        </nav>

        {isAdmin && (
          <>
            <div className="sidebar-label management-label">MANAGEMENT</div>
            <nav className="navigation" aria-label="Management">
              {administrationNavigation.map(renderNavigationItem)}
            </nav>
          </>
        )}

        <div className="sidebar-bottom">
          <div className="sidebar-label preferences-label">PREFERENCES</div>
          <button
            type="button"
            className={`nav-item ${activePage === "Settings" ? "active" : ""}`}
            onClick={() => navigate("Settings")}
            aria-current={activePage === "Settings" ? "page" : undefined}
          >
            <span className="nav-item-icon"><Settings size={18} strokeWidth={1.8} /></span>
            <span className="nav-item-label">Settings</span>
            {activePage === "Settings" && <span className="nav-active-indicator" aria-hidden="true" />}
          </button>

          <div className="tailor-card">
            <div className="tailor-avatar" aria-hidden="true"><Scissors size={17} /></div>
            <div className="tailor-details">
              <strong title={user?.name || "User"}>{user?.name || "User"}</strong>
              <span>{isAdmin ? "Administrator" : "Staff member"}</span>
            </div>
            <span className="account-status" title="Signed in" />
          </div>

          <button type="button" className="nav-item logout-button" onClick={onLogout}>
            <span className="nav-item-icon"><LogOut size={18} strokeWidth={1.8} /></span>
            <span className="nav-item-label">Sign out</span>
          </button>

          <div className="version">THREAD & NEEDLE <span>·</span> V1.0.0</div>
        </div>
      </aside>
    </>
  );
}

export default AppSidebar;
