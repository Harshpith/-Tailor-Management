
function DashboardStatus({
  activePage,
  dashboardLoading,
  dashboardError,
  lastUpdated,
  setDashboardLoading,
  refreshDashboardData,
}) {
  return (
    <>
      {activePage === "Overview" && dashboardLoading && (
        <div className="empty-state">
          Loading dashboard data...
        </div>
      )}

      {activePage === "Overview" && dashboardError && (
        <div className="empty-state">
          <p>{dashboardError}</p>

          <button
            className="secondary-button"
            onClick={() => {
              setDashboardLoading(true);
              refreshDashboardData();
            }}
          >
            Try Again
          </button>
        </div>
      )}

      {activePage === "Overview" &&
        !dashboardLoading &&
        !dashboardError &&
        lastUpdated && (
          <p className="dashboard-updated">
            Last updated:{" "}
            {lastUpdated.toLocaleTimeString("en-IN")}
          </p>
        )}
    </>
  );
}

export default DashboardStatus;
