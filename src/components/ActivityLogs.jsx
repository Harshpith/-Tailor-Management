
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  RefreshCw,
  Search,
  CalendarDays,
  User,
  Clock,
  ClipboardList,
  Eye,
  X,
  Mail,
  Hash,
  Download,
  FileText,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { apiFetch } from "../utils/api";
import "./ActivityLogs.css";

const API_URL = "http://localhost:5001/api";

function ActivityLogs() {
  const shouldReduceMotion = useReducedMotion();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("All");
  const [actionFilter, setActionFilter] = useState("All");

  const [selectedLog, setSelectedLog] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedStartDate, setAppliedStartDate] = useState("");
  const [appliedEndDate, setAppliedEndDate] = useState("");

  // FETCH ACTIVITY LOGS
  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch(`${API_URL}/activity-logs`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load activity logs."
        );
      }

      setLogs(result.data || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchLogs]);

  // FILTER ACTIVITY LOGS
  const filteredLogs = logs.filter((log) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      (log.description || "").toLowerCase().includes(searchValue) ||
      (log.action || "").toLowerCase().includes(searchValue) ||
      (log.performedBy?.name || "")
        .toLowerCase()
        .includes(searchValue) ||
      (log.performedBy?.email || "")
        .toLowerCase()
        .includes(searchValue);

    const matchesEntity =
      entityFilter === "All" || log.entityType === entityFilter;

    const matchesAction =
      actionFilter === "All" ||
      (log.action || "")
        .toLowerCase()
        .includes(actionFilter.toLowerCase());

    const logDate = new Date(log.createdAt);

    const matchesStartDate =
      !appliedStartDate ||
      logDate >= new Date(`${appliedStartDate}T00:00:00`);

    const matchesEndDate =
      !appliedEndDate ||
      logDate <= new Date(`${appliedEndDate}T23:59:59.999`);

    return (
      matchesSearch &&
      matchesEntity &&
      matchesAction &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  // PAGINATION
  const totalPages = Math.max(
    1,
    Math.ceil(filteredLogs.length / pageSize)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const startIndex = (safeCurrentPage - 1) * pageSize;

  const paginatedLogs = filteredLogs.slice(
    startIndex,
    startIndex + pageSize
  );

  const firstRecord =
    filteredLogs.length === 0 ? 0 : startIndex + 1;

  const lastRecord = Math.min(
    startIndex + pageSize,
    filteredLogs.length
  );

  // DATE FORMATTING
  function formatDate(value) {
    if (!value) return "N/A";

    return new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // ACTION BADGES
  function getActionClass(action) {
    const value = (action || "").toLowerCase();

    if (value.includes("created")) return "created";
    if (value.includes("updated")) return "updated";
    if (value.includes("deleted")) return "deleted";
    if (value.includes("approved")) return "approved";
    if (value.includes("rejected")) return "rejected";
    if (value.includes("activated")) return "activated";
    if (value.includes("deactivated")) return "deactivated";

    return "default";
  }

  // FORMAT ADDITIONAL DETAILS
  function formatDetails(details) {
    if (
      !details ||
      typeof details !== "object" ||
      Object.keys(details).length === 0
    ) {
      return null;
    }

    return JSON.stringify(details, null, 2);
  }

  // CSV EXPORT
  const exportActivityLogs = () => {
    if (filteredLogs.length === 0) return;

    const headers = [
      "Activity",
      "Description",
      "Performed By",
      "Email",
      "Role",
      "Module",
      "Entity ID",
      "Date & Time",
      "Details",
    ];

    const escapeCSV = (value) => {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = filteredLogs.map((log) => [
      log.action,
      log.description,
      log.performedBy?.name || "Unknown",
      log.performedBy?.email || "",
      log.performedBy?.role || "",
      log.entityType,
      log.entityId || "",
      formatDate(log.createdAt),
      JSON.stringify(log.details || {}),
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `activity-logs-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // HTML ESCAPING FOR PDF REPORT
  const escapeHTML = (value) => {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  // PDF AUDIT REPORT EXPORT
  const exportActivityLogsPDF = () => {
    if (filteredLogs.length === 0) return;

    const reportDate = new Date().toLocaleString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const uniqueUsers = new Set(
      filteredLogs
        .map((log) => log.performedBy?._id)
        .filter(Boolean)
    ).size;

    const uniqueModules = new Set(
      filteredLogs.map((log) => log.entityType).filter(Boolean)
    ).size;

    const actionSummary = filteredLogs.reduce((summary, log) => {
      const action = log.action || "Other";
      summary[action] = (summary[action] || 0) + 1;
      return summary;
    }, {});

    const filterRows = [
      ["Search", search || "All activities"],
      ["Module", entityFilter],
      ["Action", actionFilter],
      [
        "Date Range",
        appliedStartDate || appliedEndDate
          ? `${appliedStartDate || "Any date"} to ${
              appliedEndDate || "Any date"
            }`
          : "All dates",
      ],
    ];

    const tableRows = filteredLogs
      .map((log) => {
        const details = log.details
          ? JSON.stringify(log.details, null, 2)
          : "No additional details";

        return `
          <tr>
            <td>
              <strong>${escapeHTML(log.action || "N/A")}</strong>
              <div class="description">
                ${escapeHTML(log.description || "No description")}
              </div>
            </td>

            <td>
              <strong>${escapeHTML(
                log.performedBy?.name || "Unknown user"
              )}</strong>
              <div class="muted">
                ${escapeHTML(log.performedBy?.role || "Unknown role")}
              </div>
              <div class="muted">
                ${escapeHTML(log.performedBy?.email || "")}
              </div>
            </td>

            <td>${escapeHTML(log.entityType || "N/A")}</td>

            <td>${escapeHTML(formatDate(log.createdAt))}</td>

            <td>
              <div class="record-id">
                ${escapeHTML(log.entityId || "Not recorded")}
              </div>
              <details>
                <summary>View details</summary>
                <pre>${escapeHTML(details)}</pre>
              </details>
            </td>
          </tr>
        `;
      })
      .join("");

    const summaryRows = Object.entries(actionSummary)
      .map(
        ([action, count]) => `
          <div class="summary-item">
            <span>${escapeHTML(action)}</span>
            <strong>${count}</strong>
          </div>
        `
      )
      .join("");

    const reportFilters = filterRows
      .map(
        ([label, value]) => `
          <div class="filter-item">
            <span>${escapeHTML(label)}</span>
            <strong>${escapeHTML(value)}</strong>
          </div>
        `
      )
      .join("");

    const reportHTML = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />

        <title>THREAD & NEEDLE - Activity Audit Report</title>

        <style>
          @page {
            size: A4 landscape;
            margin: 15mm 12mm 18mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 0;
            font-family: Arial, Helvetica, sans-serif;
            color: #302d26;
            background: #ffffff;
            font-size: 11px;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .report-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: 17px;
            border-bottom: 2px solid #806748;
          }

          .brand {
            font-size: 25px;
            font-weight: 800;
            letter-spacing: 2px;
            color: #40382c;
          }

          .brand-subtitle {
            margin-top: 5px;
            color: #806748;
            font-size: 10px;
            letter-spacing: 3px;
          }

          .report-meta {
            text-align: right;
            color: #716b61;
            line-height: 1.8;
          }

          .report-title {
            margin: 23px 0 5px;
            font-size: 21px;
            color: #40382c;
          }

          .report-description {
            color: #817a70;
            margin-bottom: 18px;
          }

          .section-title {
            font-size: 13px;
            font-weight: 700;
            margin: 20px 0 10px;
            color: #594a36;
          }

          .stats {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            margin-bottom: 16px;
          }

          .stat-card {
            padding: 13px;
            border: 1px solid #e7dfd2;
            background: #f8f6f1;
            border-radius: 5px;
          }

          .stat-card span {
            display: block;
            color: #817a70;
            margin-bottom: 7px;
            font-size: 10px;
          }

          .stat-card strong {
            font-size: 22px;
            color: #604c34;
          }

          .filter-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 9px;
          }

          .filter-item {
            padding: 10px;
            background: #faf9f6;
            border: 1px solid #eae4da;
            border-radius: 4px;
            min-width: 0;
          }

          .filter-item span {
            display: block;
            color: #888075;
            font-size: 9px;
            margin-bottom: 5px;
          }

          .filter-item strong {
            display: block;
            overflow-wrap: anywhere;
            color: #463d30;
          }

          .summary-list {
            display: flex;
            flex-wrap: wrap;
            gap: 9px;
          }

          .summary-item {
            display: flex;
            gap: 12px;
            align-items: center;
            padding: 8px 12px;
            background: #f8f6f1;
            border: 1px solid #e7dfd2;
            border-radius: 4px;
          }

          .summary-item strong {
            color: #806748;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
            table-layout: fixed;
          }

          thead {
            display: table-header-group;
          }

          th {
            padding: 10px 8px;
            text-align: left;
            color: #ffffff;
            background: #4a4438;
            font-size: 9px;
            letter-spacing: 0.5px;
          }

          td {
            padding: 9px 8px;
            border-bottom: 1px solid #e9e4dc;
            vertical-align: top;
            overflow-wrap: anywhere;
            line-height: 1.5;
          }

          tbody tr:nth-child(even) {
            background: #faf9f6;
          }

          tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }

          th:nth-child(1) { width: 25%; }
          th:nth-child(2) { width: 19%; }
          th:nth-child(3) { width: 10%; }
          th:nth-child(4) { width: 17%; }
          th:nth-child(5) { width: 29%; }

          .description {
            margin-top: 4px;
            color: #625c53;
          }

          .muted {
            color: #827b71;
            font-size: 9px;
          }

          .record-id {
            font-size: 9px;
            overflow-wrap: anywhere;
          }

          details {
            margin-top: 5px;
          }

          summary {
            color: #806748;
            cursor: pointer;
            font-size: 9px;
          }

          pre {
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            font-size: 8px;
            color: #625c53;
            background: #f3f0e9;
            padding: 6px;
            border-radius: 3px;
          }

          .report-footer {
            margin-top: 22px;
            padding-top: 10px;
            border-top: 1px solid #ded6c9;
            display: flex;
            justify-content: space-between;
            color: #8a8378;
            font-size: 9px;
          }

          @media print {
            .report-footer {
              position: fixed;
              bottom: -11mm;
              left: 0;
              right: 0;
            }

            .page-number::after {
              content: counter(page);
            }
          }

          @media screen {
            body {
              padding: 25px;
              max-width: 1400px;
              margin: auto;
            }
          }
        </style>
      </head>

      <body>
        <header class="report-header">
          <div>
            <div class="brand">THREAD & NEEDLE</div>
            <div class="brand-subtitle">TAILOR MANAGEMENT SYSTEM</div>
          </div>

          <div class="report-meta">
            <strong>CONFIDENTIAL AUDIT REPORT</strong><br />
            Generated: ${escapeHTML(reportDate)}<br />
            Total Records: ${filteredLogs.length}
          </div>
        </header>

        <h1 class="report-title">Activity Audit Report</h1>

        <div class="report-description">
          Complete record of administrative and staff activities.
        </div>

        <h2 class="section-title">Activity Overview</h2>

        <div class="stats">
          <div class="stat-card">
            <span>Total Activities</span>
            <strong>${filteredLogs.length}</strong>
          </div>

          <div class="stat-card">
            <span>Users Recorded</span>
            <strong>${uniqueUsers}</strong>
          </div>

          <div class="stat-card">
            <span>Modules Recorded</span>
            <strong>${uniqueModules}</strong>
          </div>
        </div>

        <h2 class="section-title">Applied Filters</h2>

        <div class="filter-grid">
          ${reportFilters}
        </div>

        <h2 class="section-title">Action Summary</h2>

        <div class="summary-list">
          ${summaryRows}
        </div>

        <h2 class="section-title">
          Detailed Activity Records
        </h2>

        <table>
          <thead>
            <tr>
              <th>ACTIVITY / DESCRIPTION</th>
              <th>PERFORMED BY</th>
              <th>MODULE</th>
              <th>DATE & TIME</th>
              <th>RECORD ID / ADDITIONAL DETAILS</th>
            </tr>
          </thead>

          <tbody>
            ${tableRows}
          </tbody>
        </table>

        <footer class="report-footer">
          <span>THREAD & NEEDLE | System Generated Report</span>
          <span>Page <span class="page-number"></span></span>
        </footer>

        <script>
          window.onload = function () {
            window.focus();
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      window.alert(
        "The PDF report window was blocked. Please allow pop-ups for this website and try again."
      );
      return;
    }

    printWindow.document.open();
    printWindow.document.write(reportHTML);
    printWindow.document.close();
  };

  return (
    <motion.section className="activity-page" initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}>
      {/* PAGE HEADER */}
      <div className="activity-intro">
        <div>
          <span className="panel-kicker">SYSTEM AUDIT TRAIL</span>
          <h2>Activity Logs</h2>
          <p>
            Monitor actions performed by Admin and Staff across your
            tailoring business.
          </p>
        </div>

        <div className="activity-header-actions">
          <div className="activity-export-actions" aria-label="Export activity records">
            <button
              type="button"
              className="activity-action-button activity-export-button"
              onClick={exportActivityLogsPDF}
              disabled={loading || filteredLogs.length === 0}
            >
              <FileText size={16} />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              className="activity-action-button activity-export-button"
              onClick={exportActivityLogs}
              disabled={loading || filteredLogs.length === 0}
            >
              <Download size={16} />
              <span>Export CSV</span>
            </button>
          </div>

          <button
            type="button"
            className="activity-action-button activity-refresh-button"
            onClick={fetchLogs}
            disabled={loading}
            aria-label="Refresh activity logs"
            title="Refresh activity logs"
          >
            <RefreshCw size={16} className={loading ? "activity-refreshing" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ACTIVITY STATISTICS */}
      <div className="activity-stats">
        <div className="panel activity-stat-card">
          <div className="activity-stat-icon">
            <Activity size={20} />
          </div>
          <span>Total Activities</span>
          <strong>{logs.length}</strong>
        </div>

        <div className="panel activity-stat-card">
          <div className="activity-stat-icon">
            <User size={20} />
          </div>
          <span>Users Recorded</span>
          <strong>
            {
              new Set(
                logs
                  .map((log) => log.performedBy?._id)
                  .filter(Boolean)
              ).size
            }
          </strong>
        </div>

        <div className="panel activity-stat-card">
          <div className="activity-stat-icon">
            <ClipboardList size={20} />
          </div>
          <span>Modules Recorded</span>
          <strong>
            {new Set(logs.map((log) => log.entityType)).size}
          </strong>
        </div>
      </div>

      {/* ACTIVITY RECORDS */}
      <div className="panel activity-records-panel">
        <div className="activity-panel-heading">
          <div>
            <span className="panel-kicker">RECORD HISTORY</span>
            <h3>Recent Activities</h3>
            <p>Latest 200 recorded activities.</p>
          </div>

          <span className="activity-record-count">
            {filteredLogs.length} records
          </span>
        </div>

        {/* SEARCH AND FILTERS */}
        <div className="activity-filters">
          <div className="activity-filter-primary">
            <div className="activity-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search activities or users..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <select
            value={entityFilter}
            onChange={(event) => {
              setEntityFilter(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="All">All Modules</option>
            <option value="Customer">Customers</option>
            <option value="Measurement">Measurements</option>
            <option value="Order">Orders</option>
            <option value="Staff">Staff</option>
          </select>

          <select
            value={actionFilter}
            onChange={(event) => {
              setActionFilter(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="All">All Actions</option>
            <option value="Created">Created</option>
            <option value="Updated">Updated</option>
            <option value="Deleted">Deleted</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Activated">Activated</option>
            <option value="Deactivated">Deactivated</option>
          </select>

          </div>

          {/* DATE FILTER */}
          <div className="activity-date-range">
          <div className="activity-date-filter">
            <label htmlFor="activity-start-date">From</label>
            <input
              id="activity-start-date"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>

          <div className="activity-date-filter">
            <label htmlFor="activity-end-date">To</label>
            <input
              id="activity-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>

          <button
            type="button"
            className="activity-date-apply"
            onClick={() => {
              setAppliedStartDate(startDate);
              setAppliedEndDate(endDate);
              setCurrentPage(1);
            }}
          >
            Apply Dates
          </button>

          <button
            type="button"
            className="activity-date-clear"
            onClick={() => {
              setStartDate("");
              setEndDate("");
              setAppliedStartDate("");
              setAppliedEndDate("");
              setCurrentPage(1);
            }}
          >
            Clear Dates
          </button>
          </div>
        </div>

        {/* LOADING, ERROR, EMPTY OR TABLE */}
        {loading ? (
          <div className="activity-message">
            Loading activity records...
          </div>
        ) : error ? (
          <div className="activity-message activity-error">
            <p>{error}</p>
            <button
              type="button"
              className="secondary-button"
              onClick={fetchLogs}
            >
              Try Again
            </button>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="activity-empty">
            <Activity size={30} />
            <strong>No activities found</strong>
            <span>
              Activities will appear here when users perform actions.
            </span>
          </div>
        ) : (
          <div className="activity-table-wrapper">
            <table className="activity-table">
              <thead>
                <tr>
                  <th>ACTIVITY</th>
                  <th>PERFORMED BY</th>
                  <th>MODULE</th>
                  <th>DATE & TIME</th>
                  <th>DETAILS</th>
                </tr>
              </thead>

              <tbody>
                {paginatedLogs.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <div className="activity-description">
                        <span
                          className={`activity-action ${getActionClass(
                            log.action
                          )}`}
                        >
                          {log.action}
                        </span>

                        <strong>{log.description}</strong>
                      </div>
                    </td>

                    <td>
                      <div className="activity-user">
                        <div className="activity-user-avatar">
                          {(log.performedBy?.name || "?")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>
                            {log.performedBy?.name || "Unknown user"}
                          </strong>
                          <span>
                            {log.performedBy?.role || "Unknown role"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="activity-module">
                        {log.entityType}
                      </span>
                    </td>

                    <td>
                      <div className="activity-date">
                        <CalendarDays size={15} />
                        {formatDate(log.createdAt)}
                      </div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="activity-view-button"
                        onClick={() => setSelectedLog(log)}
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* PAGINATION */}
            <div className="activity-pagination">
              <div className="activity-pagination-info">
                <span>Show</span>

                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setCurrentPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>

                <span>entries</span>

                <span>
                  Showing {firstRecord}–{lastRecord} of{" "}
                  {filteredLogs.length} records
                </span>
              </div>

              <div className="activity-pagination-buttons">
                <button
                  type="button"
                  disabled={safeCurrentPage <= 1}
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                >
                  Previous
                </button>

                <span>
                  Page {safeCurrentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={safeCurrentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FOOTER */}
        <div className="activity-footer">
          <Clock size={14} />
          Activity history is sorted newest first.
        </div>
      </div>

      {/* ACTIVITY DETAILS MODAL */}
      {selectedLog && (
        <div
          className="activity-modal-overlay"
          onClick={() => setSelectedLog(null)}
        >
          <section
            className="activity-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="activity-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="activity-modal-header">
              <div>
                <span className="panel-kicker">AUDIT RECORD</span>
                <h3 id="activity-detail-title">Activity Details</h3>
              </div>

              <button
                type="button"
                className="activity-modal-close"
                onClick={() => setSelectedLog(null)}
                aria-label="Close activity details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="activity-detail-content">
              <div className="activity-detail-action">
                <span
                  className={`activity-action ${getActionClass(
                    selectedLog.action
                  )}`}
                >
                  {selectedLog.action}
                </span>

                <p>
                  {selectedLog.description ||
                    "No description available."}
                </p>
              </div>

              <div className="activity-detail-grid">
                <div className="activity-detail-item">
                  <span>Performed By</span>
                  <strong>
                    {selectedLog.performedBy?.name || "Unknown user"}
                  </strong>
                </div>

                <div className="activity-detail-item">
                  <span>Role</span>
                  <strong>
                    {selectedLog.performedBy?.role || "Unknown role"}
                  </strong>
                </div>

                <div className="activity-detail-item">
                  <span>Email</span>
                  <strong>
                    <Mail size={14} />
                    {selectedLog.performedBy?.email || "Not available"}
                  </strong>
                </div>

                <div className="activity-detail-item">
                  <span>Module</span>
                  <strong>{selectedLog.entityType || "N/A"}</strong>
                </div>

                <div className="activity-detail-item">
                  <span>Record ID</span>
                  <strong className="activity-id-value">
                    <Hash size={14} />
                    {selectedLog.entityId || "Not recorded"}
                  </strong>
                </div>

                <div className="activity-detail-item">
                  <span>Date & Time</span>
                  <strong>
                    {formatDate(selectedLog.createdAt)}
                  </strong>
                </div>
              </div>

              <div className="activity-detail-extra">
                <h4>Additional Information</h4>

                {formatDetails(selectedLog.details) ? (
                  <pre>
                    {formatDetails(selectedLog.details)}
                  </pre>
                ) : (
                  <p>
                    No additional details were recorded for this activity.
                  </p>
                )}
              </div>
            </div>

            <div className="activity-modal-footer">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setSelectedLog(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </motion.section>
  );
}

export default ActivityLogs;
