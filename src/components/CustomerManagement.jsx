
import { useEffect, useState } from "react";
import { apiFetch } from "../utils/api";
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
  Eye
} from "lucide-react";

import "./CustomerManagement.css";

const API_URL = "http://localhost:5001/api/customers";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
};
const formatMeasurementLabel = (label) => {
  return label
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());
};

const formatMeasurementValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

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
function CustomerManagement({ autoOpenAddForm, onAddFormOpened, role = "staff" }) {
  const isAdmin = role === "admin";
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


  // Fetch customers from MongoDB when the page loads.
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

      if (isMounted) {
        setCustomers(result.data || []);
      }
    } catch (err) {
      if (isMounted) {
        setError(err.message || "Could not connect to the server.");
      }
    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
  };

  loadCustomers();

  return () => {
    isMounted = false;
  };
}, []);

  // Open the form for a new customer.
  const handleAdd = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setError("");
    setShowForm(true);
  };
  
  useEffect(() => {
  if (!autoOpenAddForm) return;

  const timer = setTimeout(() => {
    handleAdd();
    onAddFormOpened?.();
  }, 0);

  return () => clearTimeout(timer);
}, [autoOpenAddForm, onAddFormOpened]);

  // Open the form with existing customer details.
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
  };

  // Update form fields.
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Add a new customer or update an existing customer.
  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const method = editingId ? "PUT" : "POST";

      const response = await apiFetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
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

  // Delete a customer from MongoDB.
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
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

      await fetchCustomers();
    } catch (err) {
      setError(err.message || "Could not delete customer.");
    }
  };
  // Open a customer's profile and load their measurement history.
const handleViewProfile = async (customer) => {
  setSelectedCustomer(customer);
  setCustomerMeasurements([]);
  setProfileError("");
  setProfileLoading(true);

  try {
    const response = await apiFetch(
      `http://localhost:5001/api/measurements/customer/${customer._id}`
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Unable to load measurement history."
      );
    }

    setCustomerMeasurements(result.data || []);
  } catch (err) {
    setProfileError(err.message || "Could not load customer profile.");
  } finally {
    setProfileLoading(false);
  }
};

  // Search by customer name, phone number or MongoDB ID.
  
const filteredCustomers = customers
  .filter((customer) => {
    const query = search.toLowerCase();

    return (
      customer.name.toLowerCase().includes(query) ||
      customer.phone.includes(query) ||
      customer._id.toLowerCase().includes(query)
    );
  })
  .sort((a, b) => {
    const dateA = new Date(a.createdAt || 0).getTime();
    const dateB = new Date(b.createdAt || 0).getTime();

    return sortOrder === "newest"
      ? dateB - dateA
      : dateA - dateB;
  });


  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="customer-management">
      <div className="customer-heading">
        <div>
          <p className="customer-eyebrow">CUSTOMER DIRECTORY</p>
          <h2>Customers</h2>
          <p>Manage your customer information in one place.</p>
        </div>

        <button
          className="customer-add-button"
          onClick={handleAdd}
          type="button"
        >
          <Plus size={18} />
          Add Customer
        </button>
      </div>

      <div className="customer-summary">
        <div className="customer-summary-icon">
          <Users size={23} />
        </div>

        <div>
          <span>Total Customers</span>
          <h3>{customers.length}</h3>
        </div>
      </div>

      {error && (
        <div className="customer-error">
          {error}
        </div>
      )}
      {selectedCustomer && (
  <section className="customer-profile-card">
    <div className="customer-profile-heading">
      <div>
        <p className="customer-eyebrow">CUSTOMER PROFILE</p>
        <h3>{selectedCustomer.name}</h3>
        <p>
          Customer ID: CUS-
          {selectedCustomer._id.slice(-6).toUpperCase()}
        </p>
      </div>

      <button
        type="button"
        className="customer-close-button"
        onClick={() => {
          setSelectedCustomer(null);
          setCustomerMeasurements([]);
          setProfileError("");
        }}
      >
        <X size={20} />
      </button>
    </div>

    <div className="customer-profile-details">
      <p><strong>Phone:</strong> {selectedCustomer.phone || "—"}</p>
      <p><strong>Email:</strong> {selectedCustomer.email || "—"}</p>
      <p><strong>Address:</strong> {selectedCustomer.address || "—"}</p>
      <p><strong>Registered:</strong> {formatDate(selectedCustomer.createdAt)}</p>
      {selectedCustomer.notes && (
        <p><strong>Notes:</strong> {selectedCustomer.notes}</p>
      )}
    </div>

    <div className="customer-profile-history">
      <h3>Measurement History</h3>

      {profileLoading ? (
        <p>Loading measurement history...</p>
      ) : profileError ? (
        <div className="customer-error">{profileError}</div>
      ) : customerMeasurements.length === 0 ? (
        <p>No measurement records found for this customer.</p>
      ) : (
        customerMeasurements.map((measurement) => (
          <div className="customer-measurement-card" key={measurement._id}>
            <div className="customer-measurement-heading">
              <div>
                <strong>
                  Measurement — {formatDate(measurement.createdAt)}
                </strong>
                <p>Version: {measurement.version || 1}</p>
              </div>

              <span
                className={`customer-status customer-status-${(
                  measurement.status || "Pending"
                ).toLowerCase()}`}
              >
                {measurement.status || "Pending"}
              </span>
            </div>

            {measurement.shirt && (
              <div className="customer-garment-section">
                <h4>Shirt Measurements</h4>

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
                <h4>Pant Measurements</h4>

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
              <p className="customer-measurement-notes">
                <strong>Notes:</strong> {measurement.notes}
              </p>
            )}

            {measurement.reviewedAt && (
              <div className="customer-review-details">
                <p>
                  <strong>Reviewed by:</strong>{" "}
                  {measurement.reviewedBy || "—"}
                </p>
                <p>
                  <strong>Reviewed on:</strong>{" "}
                  {formatDate(measurement.reviewedAt)}
                </p>
                {measurement.rejectionReason && (
                  <p>
                    <strong>Rejection reason:</strong>{" "}
                    {measurement.rejectionReason}
                  </p>
                )}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  </section>
)}

      {showForm && (
        <section className="customer-form-card">
          <div className="customer-form-heading">
            <div>
              <h3>{editingId ? "Edit Customer" : "Add New Customer"}</h3>
              <p>Enter the customer's contact information.</p>
            </div>

            <button
              className="customer-close-button"
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setFormData(emptyForm);
              }}
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="customer-form-grid">
              <div className="customer-field">
                <label>Customer Name *</label>
                <input
                  type="text"
                  name="name"
                  placeholder="Enter full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="customer-field">
                <label>Phone Number *</label>
                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="customer-field">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              <div className="customer-field">
                <label>Address</label>
                <input
                  type="text"
                  name="address"
                  placeholder="Enter address"
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>

              <div className="customer-field customer-full-width">
                <label>Notes</label>
                <textarea
                  name="notes"
                  placeholder="Additional customer details..."
                  value={formData.notes}
                  onChange={handleChange}
                  rows="3"
                />
              </div>
            </div>

            <div className="customer-form-actions">
              <button
                type="button"
                className="customer-cancel-button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setFormData(emptyForm);
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="customer-save-button"
                disabled={saving}
              >
                <Save size={17} />
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Customer"
                    : "Save Customer"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="customer-table-card">
        <div className="customer-table-heading">
          <div>
            <h3>All Customers</h3>
            <p>{filteredCustomers.length} customer records found</p>
          </div>

          <div className="customer-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search name, phone or ID..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

<select
  className="customer-sort-select"
  value={sortOrder}
  onChange={(event) => setSortOrder(event.target.value)}
>
  <option value="newest">Newest First</option>
  <option value="oldest">Oldest First</option>
</select>

        </div>

        {loading ? (
          <div className="customer-empty-state">
            <p>Loading customers from MongoDB...</p>
          </div>
        ) : filteredCustomers.length > 0 ? (
          <div className="customer-table-wrapper">
            <table className="customer-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Customer ID</th>
                  <th>Added On</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer._id}>
                    <td>
                      <div className="customer-name-cell">
                        <div className="customer-avatar">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <strong>{customer.name}</strong>
                      </div>
                    </td>

                    <td>
                      <div className="customer-contact-cell">
                        <span>
                          <Phone size={14} /> {customer.phone}
                        </span>

                        {customer.email && (
                          <span>
                            <Mail size={14} /> {customer.email}
                          </span>
                        )}

                        {customer.address && (
                          <span>
                            <MapPin size={14} /> {customer.address}
                          </span>
                        )}
                      </div>
                    </td>

                    <td>
                      CUS-{customer._id.slice(-6).toUpperCase()}
                    </td>

                    <td>{formatDate(customer.createdAt)}</td>

                    <td>
                      <div className="customer-actions">
                        <button
  type="button"
  className="customer-view-action"
  onClick={() => handleViewProfile(customer)}
  title="View customer profile"
>
  <Eye size={16} />
</button>
                        <button
                          type="button"
                          className="customer-edit-action"
                          onClick={() => handleEdit(customer)}
                          title="Edit customer"
                        >
                          <Pencil size={16} />
                        </button>

                        {isAdmin && (
                          <button
                            type="button"
                            className="customer-delete-action"
                            onClick={() => handleDelete(customer._id)}
                            title="Delete customer"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="customer-empty-state">
            <Users size={36} />

            <h3>
              {search ? "No matching customers" : "No customers yet"}
            </h3>

            <p>
              {search
                ? "Try searching with a different name or phone number."
                : "Add your first customer to get started."}
            </p>

            {!search && (
              <button
                onClick={handleAdd}
                className="customer-add-button"
                type="button"
              >
                <Plus size={17} />
                Add First Customer
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default CustomerManagement;
