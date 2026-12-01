
import {
  Menu,
  CalendarDays,
  Bell,
  ClipboardCheck,
  CircleAlert,
  CheckCircle2,
} from "lucide-react";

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
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="mobile-menu"
          onClick={() => setMobileMenu(true)}
        >
          <Menu size={22} />
        </button>

        <div className="breadcrumb">
          Workspace <span>/</span>{" "}
          <strong>{activePage}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <div className="today-date">
          <CalendarDays size={16} />
          <span>{formattedDate}</span>
        </div>

        <div className="notification-wrapper">
          <button
            className="icon-button"
            aria-label="Notifications"
            aria-expanded={notificationOpen}
            onClick={() =>
              setNotificationOpen(!notificationOpen)
            }
          >
            <Bell size={19} />

            {notifications.length > 0 && (
              <span className="notification-dot" />
            )}
          </button>

          {notificationOpen && (
            <div className="notification-panel">
              <div className="notification-header">
                <strong>Notifications</strong>
                <span>{notifications.length} alerts</span>
              </div>

              <div className="notification-list">
                {notifications.length > 0 ? (
                  notifications.map((notification) => (
                    <button
                      key={notification.id}
                      className="notification-item"
                      onClick={() => {
                        handleNavigation(notification.page);
                        setNotificationOpen(false);
                      }}
                    >
                      <div
                        className={`notification-icon ${notification.type}`}
                      >
                        {notification.type === "pending" ? (
                          <ClipboardCheck size={17} />
                        ) : notification.type === "overdue" ? (
                          <CircleAlert size={17} />
                        ) : (
                          <CalendarDays size={17} />
                        )}
                      </div>

                      <div>
                        <strong>{notification.title}</strong>
                        <p>{notification.message}</p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="notification-empty">
                    <CheckCircle2 size={24} />
                    <p>You're all caught up!</p>
                    <span>No new notifications.</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="profile-avatar">
          {(user.name || "U")
            .split(" ")
            .filter(Boolean)
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()}
        </div>
      </div>
    </header>
  );
}

export default AppHeader;

