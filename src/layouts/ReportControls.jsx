
function ReportControls({
  handleExportCSV,
  handleExportPDF,
  appliedReportDateRange,
  reportDateRange,
  setReportDateRange,
  handleApplyReportRange,
  handleResetReportRange,
  reportRangeError,
  setReportRangeError,
}) {
  return (
    <>
      <div className="reports-title">
        <div>
          <span className="panel-kicker">
            BUSINESS INTELLIGENCE
          </span>
          <h2>Reports & Business Insights</h2>
          <p>
            Understand your business performance using your
            saved records.
          </p>
        </div>

        <div className="report-export-actions">
          <button
            className="secondary-button"
            onClick={handleExportCSV}
          >
            Export CSV
          </button>

          <button
            className="primary-button"
            onClick={handleExportPDF}
          >
            Export PDF Report
          </button>
        </div>
      </div>

      <div className="report-filter-panel">
        <div className="report-filter-heading">
          <div>
            <span className="panel-kicker">
              CUSTOM REPORT PERIOD
            </span>
            <p>
              Select a start and end date, then apply the
              range to update every report and export.
            </p>
          </div>

          <span className="report-active-range">
            Active:{" "}
            {new Date(
              `${appliedReportDateRange.startDate}T12:00:00`
            ).toLocaleDateString("en-IN")}{" "}
            –{" "}
            {new Date(
              `${appliedReportDateRange.endDate}T12:00:00`
            ).toLocaleDateString("en-IN")}
          </span>
        </div>

        <div className="report-filter-controls">
          <label className="report-date-field">
            <span>Start date</span>
            <input
              type="date"
              value={reportDateRange.startDate}
              max={reportDateRange.endDate || undefined}
              onChange={(event) => {
                setReportDateRange((current) => ({
                  ...current,
                  startDate: event.target.value,
                }));
                setReportRangeError("");
              }}
            />
          </label>

          <label className="report-date-field">
            <span>End date</span>
            <input
              type="date"
              value={reportDateRange.endDate}
              min={reportDateRange.startDate || undefined}
              onChange={(event) => {
                setReportDateRange((current) => ({
                  ...current,
                  endDate: event.target.value,
                }));
                setReportRangeError("");
              }}
            />
          </label>

          <div className="report-filter-buttons">
            <button
              className="primary-button"
              onClick={handleApplyReportRange}
            >
              Apply Filters
            </button>

            <button
              className="secondary-button"
              onClick={handleResetReportRange}
            >
              Reset
            </button>
          </div>
        </div>

        {reportRangeError && (
          <p className="report-filter-error" role="alert">
            {reportRangeError}
          </p>
        )}
      </div>
    </>
  );
}

export default ReportControls;
