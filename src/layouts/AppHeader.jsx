import {
  Menu,
  CalendarDays,
  Bell,
  ClipboardCheck,
  CircleAlert,
  CheckCircle2,
  Clock3,
} from "lucide-react";
import "./Appshell.css";

function AppHeader({
  activePage,
  formattedDate,
  notificationOpen,
  setNotificationOpen,
  notifications,
  handleNavigation,
  setMobileMenu,
  user,
}) {
  const initials = (user?.name || "User")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu"
          aria-label="Open navigation menu"
          onClick={() => setMobileMenu(true)}
        >
          <Menu size={21} />
        </button>

        <div className="header-heading">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>{activePage}</strong>
          </div>
          <span className="header-caption">A considered space for your craft.</span>
        </div>
      </div>

      <div className="topbar-right">
        <div className="today-date">
          <span className="today-date-icon"><CalendarDays size={15} /></span>
          <span>{formattedDate}</span>
        </div>

        <div className="notification-wrapper">
          <button
            type="button"
            className={`icon-button ${notificationOpen ? "is-open" : ""}`}
            aria-label={`Notifications${notifications.length ? `, ${notifications.length} alerts` : ""}`}
            aria-expanded={notificationOpen}
            aria-haspopup="dialog"
            onClick={() => setNotificationOpen(!notificationOpen)}
          >
            <Bell size={18} strokeWidth={1.8} />
            {notifications.length > 0 && <span className="notification-dot" />}
          </button>

          {notificationOpen && (
            <div className="notification-panel" role="dialog" aria-label="Notifications">
              <div className="notification-header">
                <div>
                  <span className="notification-kicker">WORKSPACE UPDATES</span>
                  <strong>Notifications</strong>
                </div>
                <span className="notification-total">{notifications.length} {notifications.length === 1 ? "alert" : "alerts"}</span>
              </div>

              <div className="notification-list">
                {notifications.length > 0 ? (
                  notifications.map((notification) => (
                    <button
                      type="button"
                      key={notification.id}
                      className="notification-item"
                      onClick={() => {
                        handleNavigation(notification.page);
                        setNotificationOpen(false);
                      }}
                    >
                      <div className={`notification-icon ${notification.type}`}>
                        {notification.type === "pending" ? (
                          <ClipboardCheck size={17} />
                        ) : notification.type === "overdue" ? (
                          <CircleAlert size={17} />
                        ) : (
                          <Clock3 size={17} />
                        )}
                      </div>
                      <div className="notification-copy">
                        <strong>{notification.title}</strong>
                        <p>{notification.message}</p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="notification-empty">
                    <span className="notification-empty-icon"><CheckCircle2 size={23} /></span>
                    <p>All caught up</p>
                    <span>There are no new notifications.</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="header-profile" title={user?.name || "User"}>
          <div className="profile-avatar">{initials}</div>
          <div className="header-profile-copy">
            <strong>{user?.name || "User"}</strong>
            <span>{user?.role === "admin" ? "Administrator" : "Team member"}</span>
          </div>
        </div>
      </div>
    </header>
  );
}

export default AppHeader;
