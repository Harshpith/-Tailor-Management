import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileCheck2,
  RefreshCw,
  Ruler,
  Search,
  ShieldCheck,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { apiFetch } from "../utils/api";
import "./Verification.css";

const API_URL = "http://localhost:5001/api/measurements";

const statusOptions = [
  { value: "Pending", label: "Pending", icon: Clock3 },
  { value: "Approved", label: "Approved", icon: CheckCircle2 },
  { value: "Rejected", label: "Rejected", icon: XCircle },
  { value: "All", label: "All records", icon: FileCheck2 },
];

const readableLabel = (key = "") =>
  key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());

const formatDate = (date) => {
  if (!date) return "—";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getRecordTitle = (record) => {
  if (record.templateSnapshot?.garmentName) {
    return record.templateSnapshot.garmentName;
  }
  if (record.shirt && record.pant) return "Shirt + Pant";
  if (record.shirt) return "Shirt";
  if (record.pant) return "Pant";
  return "Measurement record";
};

const getMeasurementGroups = (record) => {
  const groups = [];

  ["shirt", "pant"].forEach((garment) => {
    const values = record[garment];
    if (!values || typeof values !== "object") return;

    const measurements = Object.entries(values)
      .filter(([, value]) => value && typeof value === "object")
      .map(([key, value]) => ({
        key,
        label: readableLabel(key),
        inches: value.inches,
        cm: value.cm,
      }));

    if (measurements.length) {
      groups.push({
        title: `${garment.charAt(0).toUpperCase()}${garment.slice(1)} measurements`,
        measurements,
      });
    }
  });

  const customMeasurements = Array.isArray(record.customMeasurements)
    ? record.customMeasurements
    : [];

  if (customMeasurements.length) {
    const snapshotFields = record.templateSnapshot?.fields || [];
    groups.push({
      title: `${record.templateSnapshot?.garmentName || "Garment"} measurements`,
      measurements: customMeasurements.map((measurement) => {
        const snapshotField = snapshotFields.find(
          (field) => field.key === measurement.key
        );

        return {
          key: measurement.key,
          label:
            snapshotField?.label ||
            measurement.label ||
            readableLabel(measurement.key),
          instructions: snapshotField?.instructions,
          inches: measurement.inches,
          cm: measurement.cm,
        };
      }),
    });
  }

  return groups;
};

function Verification({ role }) {
  const isAdmin = role === "admin";
  const shouldReduceMotion = useReducedMotion();
  const [records, setRecords] = useState([]);
  const [filter, setFilter] = useState("Pending");
  const [search, setSearch] = useState("");
  const [rejectingId, setRejectingId] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchRecords = async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      const response = await apiFetch(API_URL);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load measurement records.");
      }

      setRecords(Array.isArray(result) ? result : result.data || []);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load measurement records.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    // Defer the initial request until after the effect has completed.
    // This keeps state updates out of the synchronous effect body.
    Promise.resolve().then(() => fetchRecords());
    // The workspace loads its records once when it is opened.
  }, []);

  const updateStatus = async (id, status, rejectionReason = "") => {
    if (!isAdmin) {
      setError("Only Admin users can approve or reject measurements.");
      return;
    }

    try {
      setSavingId(id);
      setError("");
      setSuccess("");

      const response = await apiFetch(`${API_URL}/${id}/review`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, rejectionReason }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update measurement status.");
      }

      setRecords((previous) =>
        previous.map((record) =>
          record._id === id ? result.data : record
        )
      );
      setSuccess(`Measurement ${status.toLowerCase()} successfully.`);
      setRejectingId(null);
      setConfirmingId(null);
      setReason("");
    } catch (err) {
      setError(err.message || "Unable to update measurement status.");
    } finally {
      setSavingId(null);
    }
  };

  const counts = useMemo(
    () => ({
      pending: records.filter((record) => record.status === "Pending").length,
      approved: records.filter((record) => record.status === "Approved").length,
      rejected: records.filter((record) => record.status === "Rejected").length,
    }),
    [records]
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records
      .filter((record) => filter === "All" || record.status === filter)
      .filter((record) => {
        if (!query) return true;
        const searchable = [
          record.customer?.name,
          record.customer?.phone,
          getRecordTitle(record),
          record.templateSnapshot?.category,
          record.status,
          record._id,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return searchable.includes(query);
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [records, filter, search]);

  const handleReject = (event, recordId) => {
    event.preventDefault();
    if (!isAdmin) return;

    if (!reason.trim()) {
      setError("Please enter a reason for rejection.");
      return;
    }

    updateStatus(recordId, "Rejected", reason.trim());
  };

  const startRejecting = (recordId) => {
    setError("");
    setConfirmingId(null);
    setRejectingId(recordId);
    setReason("");
  };

  const cancelReviewAction = () => {
    setRejectingId(null);
    setConfirmingId(null);
    setReason("");
  };

  const statCards = [
    {
      label: "Awaiting review",
      value: counts.pending,
      note: "Measurements to check",
      icon: Clock3,
      className: "pending",
    },
    {
      label: "Approved records",
      value: counts.approved,
      note: "Verified and accepted",
      icon: BadgeCheck,
      className: "approved",
    },
    {
      label: "Rejected records",
      value: counts.rejected,
      note: "Returned for correction",
      icon: XCircle,
      className: "rejected",
    },
  ];

  if (loading) {
    return (
      <div className="verification-page">
        <div className="verification-loading" role="status">
          <span className="verification-loading-mark"><ShieldCheck size={22} /></span>
          <strong>Preparing your review workspace</strong>
          <span>Loading measurement records…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="verification-page">
      <motion.header
        className="verification-heading"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.36, ease: "easeOut" }}
      >
        <div>
          <p className="verification-eyebrow">QUALITY CONTROL / FITTING RECORDS</p>
          <h2>Measurement verification</h2>
          <p>Review each fitting record carefully before it moves into production.</p>
        </div>
        <div className="verification-heading-aside">
          <span className="verification-live-dot" />
          <span>{isAdmin ? "Administrator review" : "Read-only workspace"}</span>
        </div>
      </motion.header>

      {error && (
        <motion.div className="verification-message verification-message-error" role="alert" initial={shouldReduceMotion ? false : { opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}>
          <XCircle size={17} />
          <span>{error}</span>
          <button type="button" aria-label="Dismiss error" onClick={() => setError("")}><X size={16} /></button>
        </motion.div>
      )}
      {success && (
        <motion.div className="verification-message verification-message-success" role="status" initial={shouldReduceMotion ? false : { opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}>
          <CheckCircle2 size={17} />
          <span>{success}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setSuccess("")}><X size={16} /></button>
        </motion.div>
      )}

      <section className="verification-stats" aria-label="Verification summary">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.article
              className={`verification-stat verification-stat-${stat.className}`}
              key={stat.label}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.34, delay: shouldReduceMotion ? 0 : index * 0.06 }}
            >
              <span className="verification-stat-icon"><Icon size={20} strokeWidth={1.8} /></span>
              <div className="verification-stat-copy">
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
                <small>{stat.note}</small>
              </div>
              <span className="verification-stat-index">0{index + 1}</span>
            </motion.article>
          );
        })}
      </section>

      <section className="verification-workspace">
        <div className="verification-workspace-heading">
          <div>
            <p className="verification-section-kicker">REVIEW QUEUE</p>
            <h3>Measurement records</h3>
            <p>Inspect customer details, garment measurements and review history.</p>
          </div>
          <button
            type="button"
            className="verification-refresh"
            onClick={() => fetchRecords({ silent: true })}
            disabled={refreshing}
          >
            <RefreshCw size={15} className={refreshing ? "is-spinning" : ""} />
            {refreshing ? "Refreshing" : "Refresh records"}
          </button>
        </div>

        <div className="verification-toolbar">
          <div className="verification-tabs" role="group" aria-label="Filter records by status">
            {statusOptions.map((option) => {
              const Icon = option.icon;
              const count = option.value === "Pending"
                ? counts.pending
                : option.value === "Approved"
                  ? counts.approved
                  : option.value === "Rejected"
                    ? counts.rejected
                    : records.length;

              return (
                <button
                  type="button"
                  key={option.value}
                  className={`verification-tab${filter === option.value ? " is-active" : ""}`}
                  onClick={() => setFilter(option.value)}
                  aria-pressed={filter === option.value}
                >
                  <Icon size={15} />
                  <span>{option.label}</span>
                  <small>{count}</small>
                </button>
              );
            })}
          </div>

          <label className="verification-search">
            <Search size={16} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer or garment…"
              aria-label="Search verification records"
            />
            {search && (
              <button type="button" aria-label="Clear search" onClick={() => setSearch("")}>
                <X size={14} />
              </button>
            )}
          </label>
        </div>

        <div className="verification-results-line">
          <span>Showing <strong>{filteredRecords.length}</strong> of {records.length} records</span>
          <span>Newest records first</span>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="verification-empty">
            <span className="verification-empty-icon"><FileCheck2 size={25} /></span>
            <h4>{search ? "No matching records" : "Nothing to review here"}</h4>
            <p>
              {search
                ? "Try another customer name, phone number or garment."
                : filter === "Pending"
                  ? "Your review queue is clear. New pending measurements will appear here."
                  : "There are no measurement records in this category yet."}
            </p>
            {(search || filter !== "Pending") && (
              <button type="button" onClick={() => { setSearch(""); setFilter("Pending"); }}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="verification-record-list">
            {filteredRecords.map((record, index) => {
              const title = getRecordTitle(record);
              const groups = getMeasurementGroups(record);
              const isPending = record.status === "Pending";
              const customerName = record.customer?.name || "Unknown customer";
              const customerPhone = record.customer?.phone || "No phone number";
              const isSaving = savingId === record._id;

              return (
                <motion.article
                  className="verification-record"
                  key={record._id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.28, delay: shouldReduceMotion ? 0 : Math.min(index * 0.035, 0.2) }}
                >
                  <div className="verification-record-topline">
                    <div className="verification-record-identity">
                      <span className="verification-avatar"><UserRound size={19} /></span>
                      <div className="verification-customer-copy">
                        <h4>{customerName}</h4>
                        <p>{customerPhone}</p>
                      </div>
                    </div>
                    <span className={`verification-status verification-status-${record.status?.toLowerCase() || "pending"}`}>
                      <span />{record.status || "Pending"}
                    </span>
                  </div>

                  <div className="verification-record-summary">
                    <div>
                      <span className="verification-summary-label">GARMENT / VERSION</span>
                      <strong>{title}</strong>
                      <small>Version {record.version ?? "—"}</small>
                    </div>
                    <div>
                      <span className="verification-summary-label">SUBMITTED</span>
                      <strong>{formatDate(record.createdAt)}</strong>
                    </div>
                    <div>
                      <span className="verification-summary-label">MEASUREMENTS</span>
                      <strong>{groups.reduce((total, group) => total + group.measurements.length, 0)} values</strong>
                      <small>Inches and centimeters</small>
                    </div>
                  </div>

                  {record.templateSnapshot && (
                    <div className="verification-template-meta">
                      <span>{record.templateSnapshot.category || "Garment template"}</span>
                      {record.templateSnapshot.targetGroup && <span>{record.templateSnapshot.targetGroup}</span>}
                      {record.templateSnapshot.fitType && <span>{record.templateSnapshot.fitType}</span>}
                    </div>
                  )}

                  <details className="verification-details">
                    <summary>
                      <span><Ruler size={16} /> Review measurement details</span>
                      <ChevronDown size={17} className="verification-details-chevron" />
                    </summary>
                    <div className="verification-details-content">
                      {groups.length ? groups.map((group) => (
                        <section className="verification-measurement-group" key={group.title}>
                          <h5>{group.title}</h5>
                          <div className="verification-measurement-grid">
                            {group.measurements.map((measurement) => (
                              <div className="verification-measurement" key={measurement.key}>
                                <span>{measurement.label}</span>
                                <strong>{measurement.inches ?? "—"}<small> in</small><i>/</i>{measurement.cm ?? "—"}<small> cm</small></strong>
                                {measurement.instructions && <p>{measurement.instructions}</p>}
                              </div>
                            ))}
                          </div>
                        </section>
                      )) : (
                        <p className="verification-no-values">No measurement values were found in this record.</p>
                      )}
                      {record.notes && (
                        <div className="verification-record-note">
                          <strong>Tailor's notes</strong>
                          <p>{record.notes}</p>
                        </div>
                      )}
                    </div>
                  </details>

                  {record.status === "Rejected" && (
                    <div className="verification-rejection-note">
                      <strong>Reason for rejection</strong>
                      <p>{record.rejectionReason || "No reason was provided."}</p>
                    </div>
                  )}

                  {record.reviewedAt && (
                    <p className="verification-review-meta">
                      Reviewed by <strong>{record.reviewedBy || "Admin"}</strong> · {formatDate(record.reviewedAt)}
                    </p>
                  )}

                  {isPending && isAdmin && (
                    <div className="verification-review-actions">
                      {rejectingId === record._id ? (
                        <form className="verification-reject-form" onSubmit={(event) => handleReject(event, record._id)}>
                          <label htmlFor={`verification-reason-${record._id}`}>Reason for rejection <span>*</span></label>
                          <textarea
                            id={`verification-reason-${record._id}`}
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            placeholder="Explain what needs to be corrected before approval…"
                            rows={3}
                            required
                            maxLength={1000}
                            disabled={isSaving}
                          />
                          <div className="verification-action-footer">
                            <span>{reason.length}/1000 characters</span>
                            <div>
                              <button type="button" className="verification-button verification-button-quiet" onClick={cancelReviewAction} disabled={isSaving}>Cancel</button>
                              <button type="submit" className="verification-button verification-button-reject" disabled={isSaving || !reason.trim()}>
                                <XCircle size={15} />{isSaving ? "Submitting…" : "Confirm rejection"}
                              </button>
                            </div>
                          </div>
                        </form>
                      ) : confirmingId === record._id ? (
                        <div className="verification-approve-confirm" role="group" aria-label="Confirm measurement approval">
                          <div>
                            <strong>Approve this measurement record?</strong>
                            <span>This will mark the record as verified.</span>
                          </div>
                          <div>
                            <button type="button" className="verification-button verification-button-quiet" onClick={cancelReviewAction} disabled={isSaving}>Cancel</button>
                            <button type="button" className="verification-button verification-button-approve" onClick={() => updateStatus(record._id, "Approved")} disabled={isSaving}>
                              <Check size={15} />{isSaving ? "Approving…" : "Confirm approval"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="verification-action-buttons">
                          <span>Admin decision required</span>
                          <div>
                            <button type="button" className="verification-button verification-button-reject" onClick={() => startRejecting(record._id)} disabled={isSaving}>
                              <XCircle size={15} />Reject
                            </button>
                            <button type="button" className="verification-button verification-button-approve" onClick={() => { setError(""); setRejectingId(null); setConfirmingId(record._id); }} disabled={isSaving}>
                              <CheckCircle2 size={15} />Approve record
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {isPending && !isAdmin && (
                    <div className="verification-staff-notice">
                      <ShieldCheck size={16} />
                      <span>Awaiting Admin review. Staff can inspect this record but cannot change its status.</span>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default Verification;
