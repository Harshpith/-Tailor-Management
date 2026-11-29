
import { useEffect, useState } from "react";
import { apiFetch } from "../utils/api";
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Clock,
  UserRound,
  Ruler,
} from "lucide-react";
import "./Verification.css";

const API_URL = "http://localhost:5001/api/measurements";

function Verification({ role }) {
  const isAdmin = role === "admin";
  const [records, setRecords] = useState([]);
  const [filter, setFilter] = useState("Pending");
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load measurements from MongoDB
  useEffect(() => {
    let ignore = false;

    const fetchRecords = async () => {
      try {
        const response = await apiFetch(API_URL);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to load records.");
        }

        if (!ignore) {
          setRecords(Array.isArray(result) ? result : result.data || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchRecords();

    return () => {
      ignore = true;
    };
  }, []);

  // Approve or reject through backend API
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
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          rejectionReason,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update status.");
      }

      setRecords((previous) =>
        previous.map((record) =>
          record._id === id ? result.data : record
        )
      );

      setSuccess(`Measurement ${status.toLowerCase()} successfully!`);
      setRejectingId(null);
      setReason("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const pendingCount = records.filter(
    (record) => record.status === "Pending"
  ).length;

  const approvedCount = records.filter(
    (record) => record.status === "Approved"
  ).length;

  const rejectedCount = records.filter(
    (record) => record.status === "Rejected"
  ).length;

  const filteredRecords = records
    .filter((record) => filter === "All" || record.status === filter)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";

  const readableLabel = (key) =>
    key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) =>
      letter.toUpperCase()
    );

  const handleReject = (event, recordId) => {
    event.preventDefault();

    if (!isAdmin) return;

    if (!reason.trim()) {
      setError("Please enter a reason for rejection.");
      return;
    }

    updateStatus(recordId, "Rejected", reason.trim());
  };

  // Display shirt and pant measurements
  const renderGarment = (garment, title) => {
    if (!garment) return null;

    return (
      <div className="verification-garment">
        <h4>{title} Measurements</h4>

        <div className="verification-measurements">
          {Object.entries(garment).map(([key, value]) => {
            if (!value || typeof value !== "object") return null;

            return (
              <div className="verification-measurement" key={key}>
                <span>{readableLabel(key)}</span>
                <strong>
                  {value.inches ?? "—"} in / {value.cm ?? "—"} cm
                </strong>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="verification-page">
        <p>Loading verification records...</p>
      </div>
    );
  }

  return (
    <div className="verification-page">
      <div className="verification-heading">
        <div>
          <p className="verification-eyebrow">{isAdmin ? "ADMIN WORKSPACE" : "STAFF WORKSPACE"}</p>
          <h2>Measurement Verification</h2>
          <p>Review and approve customer measurement records.</p>
        </div>
      </div>

      {error && (
        <p role="alert" style={{ color: "#b42318" }}>
          {error}
        </p>
      )}

      {success && (
        <p role="status" style={{ color: "#287a45" }}>
          {success}
        </p>
      )}

      <div className="verification-stats">
        <div className="verification-stat">
          <span className="verification-stat-icon pending-icon">
            <Clock size={21} />
          </span>
          <div>
            <p>Pending</p>
            <h3>{pendingCount}</h3>
          </div>
        </div>

        <div className="verification-stat">
          <span className="verification-stat-icon approved-icon">
            <CheckCircle2 size={21} />
          </span>
          <div>
            <p>Approved</p>
            <h3>{approvedCount}</h3>
          </div>
        </div>

        <div className="verification-stat">
          <span className="verification-stat-icon rejected-icon">
            <XCircle size={21} />
          </span>
          <div>
            <p>Rejected</p>
            <h3>{rejectedCount}</h3>
          </div>
        </div>
      </div>

      <section className="verification-list-card">
        <div className="verification-list-heading">
          <div>
            <h3>Measurement Records</h3>
            <p>Choose a status to review its records.</p>
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="verification-filter"
          >
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="All">All Records</option>
          </select>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="verification-empty">
            <ClipboardCheck size={38} />
            <h3>No records found</h3>
            <p>There are no records in this category right now.</p>
          </div>
        ) : (
          <div className="verification-record-list">
            {filteredRecords.map((record) => (
              <article className="verification-record" key={record._id}>
                <div className="verification-record-header">
                  <div className="verification-customer">
                    <span className="verification-avatar">
                      <UserRound size={19} />
                    </span>

                    <div>
                      <h4>{record.customer?.name || "Unknown Customer"}</h4>
                      <p>
                        {record.customer?.phone || "No phone"} · Version{" "}
                        {record.version}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`verification-status ${
                      record.status === "Approved"
                        ? "status-approved"
                        : record.status === "Rejected"
                          ? "status-rejected"
                          : "status-pending"
                    }`}
                  >
                    {record.status}
                  </span>
                </div>

                <div className="verification-record-meta">
                  <span>
                    <Ruler size={14} /> Inches & Centimeters
                  </span>
                  <span>Created: {formatDate(record.createdAt)}</span>
                </div>

                {renderGarment(record.shirt, "Shirt")}
                {renderGarment(record.pant, "Pant")}

                {record.notes && (
                  <p className="verification-review-info">
                    Notes: {record.notes}
                  </p>
                )}

                {record.status === "Rejected" && (
                  <div className="verification-reason">
                    <strong>Rejection reason:</strong>
                    <p>{record.rejectionReason || "No reason provided."}</p>
                  </div>
                )}

                {record.reviewedAt && (
                  <p className="verification-review-info">
                    Reviewed by {record.reviewedBy || "Admin"} ·{" "}
                    {formatDate(record.reviewedAt)}
                  </p>
                )}

                {record.status === "Pending" && isAdmin && (
                  <div className="verification-actions">
                    {rejectingId === record._id ? (
                      <form
                        className="verification-reject-form"
                        onSubmit={(event) =>
                          handleReject(event, record._id)
                        }
                      >
                        <label htmlFor={`reason-${record._id}`}>
                          Reason for rejection *
                        </label>

                        <textarea
                          id={`reason-${record._id}`}
                          value={reason}
                          onChange={(event) => setReason(event.target.value)}
                          placeholder="Explain what needs to be corrected..."
                          rows="3"
                          required
                        />

                        <div>
                          <button
                            type="button"
                            className="verification-cancel"
                            disabled={savingId === record._id}
                            onClick={() => {
                              setRejectingId(null);
                              setReason("");
                            }}
                          >
                            Cancel
                          </button>

                          <button
                            type="submit"
                            className="verification-confirm-reject"
                            disabled={savingId === record._id}
                          >
                            {savingId === record._id
                              ? "Saving..."
                              : "Confirm Rejection"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <button
                          className="verification-approve"
                          disabled={savingId === record._id}
                          onClick={() =>
                            updateStatus(record._id, "Approved")
                          }
                        >
                          <CheckCircle2 size={16} />
                          {savingId === record._id ? "Saving..." : "Approve"}
                        </button>

                        <button
                          className="verification-reject"
                          disabled={savingId === record._id}
                          onClick={() => {
                            setRejectingId(record._id);
                            setReason("");
                          }}
                        >
                          <XCircle size={16} />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                )}

                {record.status === "Pending" && !isAdmin && (
                  <p className="verification-review-info">
                    Awaiting Admin review. Staff members can view this record but cannot approve or reject it.
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Verification;
