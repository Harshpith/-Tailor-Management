
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Power,
  RefreshCw,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { apiFetch } from "../utils/api";
import "./StaffManagement.css";

const API_URL = "http://localhost:5001/api";

function StaffManagement() {
  const shouldReduceMotion = useReducedMotion();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const fetchStaff = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch(`${API_URL}/users`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load staff accounts.");
      }

      const users = result.data || result.users || [];
      setStaff(users.filter((user) => user.role === "staff"));
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  Promise.resolve().then(() => {
    fetchStaff();
  });
}, [fetchStaff]);

  const handleInputChange = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleCreateStaff = async (event) => {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError("Please fill in all three fields.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    try {
      setSaving(true);

      const response = await apiFetch(`${API_URL}/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to create staff account.");
      }

      setForm({ name: "", email: "", password: "" });
      setShowForm(false);
      setMessage("Staff account created successfully.");
      await fetchStaff();
    } catch (err) {
      setError(err.message || "Unable to create staff account.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (user) => {
    const action = user.isActive ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await apiFetch(
        `${API_URL}/users/${user._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            isActive: !user.isActive,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || `Unable to ${action} account.`);
      }

      setMessage(
        `${user.name}'s account has been ${action}d successfully.`
      );
      await fetchStaff();
    } catch (err) {
      setError(err.message || `Unable to ${action} account.`);
    }
  };

  const activeCount = staff.filter((user) => user.isActive).length;
  const inactiveCount = staff.length - activeCount;

  return (
    <motion.div className="staff-page" initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}>
      <div className="staff-heading">
        <div>
          <span className="staff-eyebrow">TEAM ADMINISTRATION</span>
          <h1>Staff Management</h1>
          <p>
            Create and manage staff accounts and control their access to the
            system.
          </p>
        </div>

        <button
          className="staff-primary-button"
          onClick={() => {
            setShowForm(!showForm);
            setError("");
            setMessage("");
          }}
        >
          {showForm ? <X size={17} /> : <UserPlus size={17} />}
          {showForm ? "Close Form" : "Add Staff"}
        </button>
      </div>

      <div className="staff-stats">
        <div className="staff-stat-card">
          <div className="staff-stat-icon">
            <Users size={20} />
          </div>
          <div>
            <span>Total Staff</span>
            <strong>{staff.length}</strong>
          </div>
        </div>

        <div className="staff-stat-card">
          <div className="staff-stat-icon staff-active-icon">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Active Accounts</span>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="staff-stat-card">
          <div className="staff-stat-icon staff-inactive-icon">
            <Power size={20} />
          </div>
          <div>
            <span>Inactive Accounts</span>
            <strong>{inactiveCount}</strong>
          </div>
        </div>
      </div>

      {message && (
        <div className="staff-message staff-success-message">
          <CheckCircle2 size={17} />
          {message}
        </div>
      )}

      {error && (
        <div className="staff-message staff-error-message">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {showForm && (
        <form className="staff-form-card" onSubmit={handleCreateStaff}>
          <div className="staff-form-heading">
            <div>
              <h2>Create Staff Account</h2>
              <p>
                Enter the details below to give a staff member login access.
              </p>
            </div>
          </div>

          <div className="staff-form-grid">
            <label className="staff-field">
              Full Name
              <input
                type="text"
                name="name"
                placeholder="Enter staff name"
                value={form.name}
                onChange={handleInputChange}
                required
              />
            </label>

            <label className="staff-field">
              Email Address
              <input
                type="email"
                name="email"
                placeholder="staff@example.com"
                value={form.email}
                onChange={handleInputChange}
                required
              />
            </label>

            <label className="staff-field staff-field-full">
              Temporary Password
              <input
                type="password"
                name="password"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleInputChange}
                minLength={6}
                required
              />
            </label>
          </div>

          <div className="staff-form-actions">
            <button
              type="button"
              className="staff-secondary-button"
              onClick={() => {
                setShowForm(false);
                setForm({ name: "", email: "", password: "" });
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="staff-primary-button"
              disabled={saving}
            >
              <UserPlus size={16} />
              {saving ? "Creating..." : "Create Staff Account"}
            </button>
          </div>
        </form>
      )}

      <div className="staff-table-card">
        <div className="staff-table-heading">
          <div>
            <h2>Team Members</h2>
            <p>Manage the staff accounts registered in your business.</p>
          </div>

          <button
            className="staff-refresh-button"
            onClick={fetchStaff}
            disabled={loading}
            title="Refresh staff list"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="staff-empty-state">Loading staff accounts...</div>
        ) : staff.length === 0 ? (
          <div className="staff-empty-state">
            <Users size={30} />
            <strong>No staff accounts yet</strong>
            <span>Create your first staff account using Add Staff.</span>
          </div>
        ) : (
          <div className="staff-table-wrapper">
            <table className="staff-table">
              <thead>
                <tr>
                  <th>STAFF MEMBER</th>
                  <th>EMAIL ADDRESS</th>
                  <th>ROLE</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {staff.map((user) => (
                  <tr key={user._id}>
                    <td>
                      <div className="staff-member-cell">
                        <div className="staff-avatar">
                          {user.name?.charAt(0)?.toUpperCase() || "S"}
                        </div>
                        <strong>{user.name}</strong>
                      </div>
                    </td>

                    <td>{user.email}</td>

                    <td>
                      <span className="staff-role-badge">
                        <ShieldCheck size={13} />
                        Staff
                      </span>
                    </td>

                    <td>
                      <span
                        className={`staff-status ${
                          user.isActive ? "is-active" : "is-inactive"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <button
                        className={`staff-action-button ${
                          user.isActive ? "deactivate-button" : "activate-button"
                        }`}
                        onClick={() => handleToggleStatus(user)}
                      >
                        <Power size={14} />
                        {user.isActive ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default StaffManagement;
