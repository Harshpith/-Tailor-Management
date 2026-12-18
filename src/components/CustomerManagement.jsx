import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  Save,
  Eye,
  ArrowUpDown,
  UserRound,
  CalendarDays,
  Ruler,
  FileText,
  ChevronDown,
} from "lucide-react";

import { apiFetch } from "../utils/api";
import "./CustomerManagement.css";

const API_URL = "http://localhost:5001/api/customers";
const MEASUREMENTS_URL = "http://localhost:5001/api/measurements/customer";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
};

const formatMeasurementLabel = (label) =>
  label
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());

const formatMeasurementValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";

  if (typeof value === "object") {
    const inches = value.inches;
    const cm = value.cm;

    if (inches !== undefined || cm !== undefined) {
      return `${inches ?? "—"} in / ${cm ?? "—"} cm`;
    }

    return JSON.stringify(value);
  }

  return String(value);
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "C";

const getStatusClass = (status = "Pending") =>
  `customer-status-${status.toLowerCase().replace(/\s+/g, "-")}`;

function CustomerManagement({
  autoOpenAddForm,
  onAddFormOpened,
  role = "staff",
}) {
  const isAdmin = role === "admin";
  const shouldReduceMotion = useReducedMotion();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerMeasurements, setCustomerMeasurements] = useState([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch(API_URL);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to fetch customers.");
      }

      setCustomers(result.data || []);
    } catch (err) {
      setError(err.message || "Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadCustomers = async () => {
      try {
        const response = await apiFetch(API_URL);
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to fetch customers.");
        }

        if (isMounted) setCustomers(result.data || []);
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Could not connect to the server.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadCustomers();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleAdd = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setError("");
    setShowForm(true);
  };

  useEffect(() => {
    if (!autoOpenAddForm) return undefined;

    const timer = setTimeout(() => {
      setEditingId(null);
      setFormData(emptyForm);
      setError("");
      setShowForm(true);
      onAddFormOpened?.();
    }, 0);

    return () => clearTimeout(timer);
  }, [autoOpenAddForm, onAddFormOpened]);

  const handleEdit = (customer) => {
    setEditingId(customer._id);
    setFormData({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      notes: customer.notes || "",
    });
    setError("");
    setShowForm(true);
    setSelectedCustomer(null);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const url = editingId ? `${API_URL}/${editingId}` : API_URL;
      const method = editingId ? "PUT" : "POST";

      const response = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save customer.");
      }

      await fetchCustomers();
      setFormData(emptyForm);
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?",
    );
    if (!confirmed) return;

    try {
      setError("");

      const response = await apiFetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete customer.");
      }

      if (selectedCustomer?._id === id) setSelectedCustomer(null);
      await fetchCustomers();
    } catch (err) {
      setError(err.message || "Could not delete customer.");
    }
  };

  const handleViewProfile = async (customer) => {
    setSelectedCustomer(customer);
    setCustomerMeasurements([]);
    setProfileError("");
    setProfileLoading(true);

    try {
      const response = await apiFetch(
        `${MEASUREMENTS_URL}/${customer._id}`,
      );
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load measurement history.",
        );
      }

      setCustomerMeasurements(result.data || []);
    } catch (err) {
      setProfileError(err.message || "Could not load customer profile.");
    } finally {
      setProfileLoading(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    const query = search.toLowerCase();

    return customers
      .filter((customer) => {
        const name = (customer.name || "").toLowerCase();
        const phone = customer.phone || "";
        const id = (customer._id || "").toLowerCase();

        return (
          name.includes(query) ||
          phone.includes(query) ||
          id.includes(query)
        );
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();

        return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
      });
  }, [customers, search, sortOrder]);

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(emptyForm);
  };

  const closeProfile = () => {
    setSelectedCustomer(null);
    setCustomerMeasurements([]);
    setProfileError("");
  };

  return (
    <motion.div
      className="customer-management"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.32, ease: "easeOut" }}
    >
      <header className="customer-heading">
        <div className="customer-heading-copy">
          <p className="customer-eyebrow">CLIENT RELATIONSHIPS</p>
          <h1>Customer directory</h1>
          <p>Every fitting, detail and relationship in one considered space.</p>
        </div>

        <motion.button
          className="customer-add-button"
          onClick={handleAdd}
          type="button"
          whileHover={shouldReduceMotion ? undefined : { y: -2 }}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
        >
          <Plus size={17} />
          Add customer
        </motion.button>
      </header>

      <section className="customer-overview">
        <div className="customer-summary-card">
          <div className="customer-summary-icon"><Users size={21} /></div>
          <div>
            <span className="customer-summary-label">Registered clients</span>
            <strong className="customer-summary-value">
              {customers.length.toLocaleString("en-IN")}
            </strong>
            <span className="customer-summary-note">Total customer records</span>
          </div>
        </div>
        <div className="customer-overview-note">
          <span className="customer-overview-mark" />
          <div>
            <strong>Your client book</strong>
            <p>Search, review and maintain customer details.</p>
          </div>
        </div>
      </section>

      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            className="customer-error"
            role="alert"
            initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
          >
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedCustomer && (
          <motion.section
            className="customer-profile-card"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: "easeOut" }}
          >
            <motion.div
              className="customer-profile-heading"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.28, delay: shouldReduceMotion ? 0 : 0.04 }}
            >
              <div className="customer-profile-identity">
                <div className="customer-profile-avatar">
                  {getInitials(selectedCustomer.name)}
                </div>
                <div>
                  <p className="customer-eyebrow">CLIENT PROFILE</p>
                  <h2>{selectedCustomer.name}</h2>
                  <span>
                    Client reference · CUS-{selectedCustomer._id.slice(-6).toUpperCase()}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="customer-icon-button"
                onClick={closeProfile}
                aria-label="Close customer profile"
              >
                <X size={18} />
              </button>
            </motion.div>

            <motion.div
              className="customer-profile-details"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.3, delay: shouldReduceMotion ? 0 : 0.09 }}
            >
              <div><Phone size={15} /><span><small>Phone</small>{selectedCustomer.phone || "—"}</span></div>
              <div><Mail size={15} /><span><small>Email</small>{selectedCustomer.email || "—"}</span></div>
              <div><MapPin size={15} /><span><small>Address</small>{selectedCustomer.address || "—"}</span></div>
              <div><CalendarDays size={15} /><span><small>Registered</small>{formatDate(selectedCustomer.createdAt)}</span></div>
              {selectedCustomer.notes && (
                <div className="customer-profile-notes"><FileText size={15} /><span><small>Notes</small>{selectedCustomer.notes}</span></div>
              )}
            </motion.div>

            <motion.div
              className="customer-profile-history"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.3, delay: shouldReduceMotion ? 0 : 0.14 }}
            >
              <div className="customer-section-heading">
                <div>
                  <p className="customer-eyebrow">RECORD HISTORY</p>
                  <h3>Measurements</h3>
                </div>
                <span className="customer-history-count">{customerMeasurements.length} records</span>
              </div>

              {profileLoading ? (
                <div className="customer-inline-state">Loading measurement history…</div>
              ) : profileError ? (
                <div className="customer-error" role="alert">{profileError}</div>
              ) : customerMeasurements.length === 0 ? (
                <div className="customer-inline-state">No measurement records found for this customer.</div>
              ) : (
                <div className="customer-measurement-list">
                  {customerMeasurements.map((measurement, index) => (
                    <motion.article
                      className="customer-measurement-card"
                      key={measurement._id}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.28,
                        delay: shouldReduceMotion ? 0 : Math.min(index * 0.045, 0.22),
                        ease: "easeOut",
                      }}
                    >
                      <div className="customer-measurement-heading">
                        <div>
                          <strong>Measurement · {formatDate(measurement.createdAt)}</strong>
                          <p>Version {measurement.version || 1}</p>
                        </div>
                        <span className={`customer-status ${getStatusClass(measurement.status || "Pending")}`}>
                          {measurement.status || "Pending"}
                        </span>
                      </div>

                      {measurement.shirt && (
                        <div className="customer-garment-section">
                          <h4><Ruler size={14} /> Shirt measurements</h4>
                          <div className="customer-measurement-grid">
                            {Object.entries(measurement.shirt)
                              .filter(([key]) => !key.startsWith("_"))
                              .map(([key, value]) => (
                                <div key={key} className="customer-measurement-item">
                                  <span>{formatMeasurementLabel(key)}</span>
                                  <strong>{formatMeasurementValue(value)}</strong>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      {measurement.pant && (
                        <div className="customer-garment-section">
                          <h4><Ruler size={14} /> Pant measurements</h4>
                          <div className="customer-measurement-grid">
                            {Object.entries(measurement.pant)
                              .filter(([key]) => !key.startsWith("_"))
                              .map(([key, value]) => (
                                <div key={key} className="customer-measurement-item">
                                  <span>{formatMeasurementLabel(key)}</span>
                                  <strong>{formatMeasurementValue(value)}</strong>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      {measurement.notes && (
                        <p className="customer-measurement-notes"><strong>Notes:</strong> {measurement.notes}</p>
                      )}

                      {measurement.reviewedAt && (
                        <div className="customer-review-details">
                          <p><strong>Reviewed by:</strong> {measurement.reviewedBy || "—"}</p>
                          <p><strong>Reviewed on:</strong> {formatDate(measurement.reviewedAt)}</p>
                          {measurement.rejectionReason && <p><strong>Rejection reason:</strong> {measurement.rejectionReason}</p>}
                        </div>
                      )}
                    </motion.article>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showForm && (
          <motion.section
            className="customer-form-card"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
          >
            <div className="customer-form-heading">
              <div>
                <p className="customer-eyebrow">{editingId ? "UPDATE CLIENT RECORD" : "NEW CLIENT RECORD"}</p>
                <h2>{editingId ? "Edit customer" : "Add a customer"}</h2>
                <p>Keep contact details accurate for every future fitting.</p>
              </div>
              <button className="customer-icon-button" type="button" onClick={closeForm} aria-label="Close form">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="customer-form-grid">
                <div className="customer-field">
                  <label htmlFor="customer-name">Customer name <span>*</span></label>
                  <input id="customer-name" type="text" name="name" placeholder="Enter full name" value={formData.name} onChange={handleChange} required />
                </div>
                <div className="customer-field">
                  <label htmlFor="customer-phone">Phone number <span>*</span></label>
                  <input id="customer-phone" type="tel" name="phone" placeholder="Enter phone number" value={formData.phone} onChange={handleChange} required />
                </div>
                <div className="customer-field">
                  <label htmlFor="customer-email">Email address</label>
                  <input id="customer-email" type="email" name="email" placeholder="Enter email address" value={formData.email} onChange={handleChange} />
                </div>
                <div className="customer-field">
                  <label htmlFor="customer-address">Address</label>
                  <input id="customer-address" type="text" name="address" placeholder="Enter address" value={formData.address} onChange={handleChange} />
                </div>
                <div className="customer-field customer-full-width">
                  <label htmlFor="customer-notes">Notes</label>
                  <textarea id="customer-notes" name="notes" placeholder="Additional customer details…" value={formData.notes} onChange={handleChange} rows={3} />
                </div>
              </div>

              <div className="customer-form-actions">
                <button type="button" className="customer-cancel-button" onClick={closeForm}>Cancel</button>
                <motion.button type="submit" className="customer-save-button" disabled={saving} whileHover={!saving && !shouldReduceMotion ? { y: -1 } : undefined} whileTap={!saving && !shouldReduceMotion ? { scale: 0.98 } : undefined}>
                  <Save size={16} />
                  {saving ? "Saving…" : editingId ? "Update customer" : "Save customer"}
                </motion.button>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <section className="customer-table-card">
        <div className="customer-table-heading">
          <div>
            <p className="customer-eyebrow">YOUR CLIENT BOOK</p>
            <h2>All customers</h2>
            <p>{filteredCustomers.length} {filteredCustomers.length === 1 ? "record" : "records"} found</p>
          </div>

          <div className="customer-table-controls">
            <label className="customer-search" htmlFor="customer-search-input">
              <Search size={17} />
              <input
                id="customer-search-input"
                type="search"
                placeholder="Search name, phone or ID…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search"><X size={15} /></button>
              )}
            </label>

            <label className="customer-sort-control">
              <ArrowUpDown size={15} />
              <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} aria-label="Sort customers">
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
        </div>

        {loading ? (
          <div className="customer-inline-state"><span className="customer-loading-dot" /> Loading customer records…</div>
        ) : filteredCustomers.length > 0 ? (
          <div className="customer-table-wrapper">
            <table className="customer-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact details</th>
                  <th>Reference</th>
                  <th>Registered</th>
                  <th><span className="customer-actions-heading">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer, index) => (
                  <motion.tr
                    key={customer._id}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 7 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.2,
                      delay: shouldReduceMotion ? 0 : Math.min(index * 0.025, 0.2),
                    }}
                  >
                    <td>
                      <div className="customer-name-cell">
                        <div className="customer-avatar">{getInitials(customer.name)}</div>
                        <div className="customer-name-copy">
                          <strong>{customer.name}</strong>
                          <span>Client</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="customer-contact-cell">
                        <span><Phone size={13} />{customer.phone || "—"}</span>
                        {customer.email && <span><Mail size={13} />{customer.email}</span>}
                        {customer.address && <span><MapPin size={13} />{customer.address}</span>}
                      </div>
                    </td>
                    <td><span className="customer-reference">CUS-{customer._id.slice(-6).toUpperCase()}</span></td>
                    <td><span className="customer-date"><CalendarDays size={13} />{formatDate(customer.createdAt)}</span></td>
                    <td>
                      <div className="customer-actions">
                        <button type="button" className="customer-view-action" onClick={() => handleViewProfile(customer)} title="View customer profile" aria-label={`View ${customer.name}`}><Eye size={15} /></button>
                        <button type="button" className="customer-edit-action" onClick={() => handleEdit(customer)} title="Edit customer" aria-label={`Edit ${customer.name}`}><Pencil size={15} /></button>
                        {isAdmin && <button type="button" className="customer-delete-action" onClick={() => handleDelete(customer._id)} title="Delete customer" aria-label={`Delete ${customer.name}`}><Trash2 size={15} /></button>}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="customer-empty-state">
            <div className="customer-empty-icon"><UserRound size={24} /></div>
            <h3>{search ? "No matching customers" : "Your client book is ready"}</h3>
            <p>{search ? "Try another name, phone number or customer reference." : "Add your first customer to begin building your client directory."}</p>
            {!search && <button onClick={handleAdd} className="customer-add-button" type="button"><Plus size={16} />Add first customer</button>}
          </div>
        )}

        {!loading && filteredCustomers.length > 0 && (
          <div className="customer-table-footer">
            <span>Showing {filteredCustomers.length} of {customers.length} customers</span>
            <span>Sorted by {sortOrder === "newest" ? "newest first" : "oldest first"}</span>
          </div>
        )}
      </section>
    </motion.div>
  );
}

export default CustomerManagement;
