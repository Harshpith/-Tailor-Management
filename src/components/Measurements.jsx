import { useEffect, useState } from "react";
import {
  ClipboardList,
  Pencil,
  Ruler,
  Save,
  Shirt,
  UserRound,
  X,
} from "lucide-react";

import { apiFetch } from "../utils/api";
import "./Measurements.css";

const API_URL = "http://localhost:5001/api";

const extractArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const shirtFields = [
  { name: "Neck", key: "neck" },
  { name: "Shoulder", key: "shoulder" },
  { name: "Chest", key: "chest" },
  { name: "Waist", key: "waist" },
  { name: "Sleeve Length", key: "sleeveLength" },
  { name: "Shirt Length", key: "shirtLength" },
  { name: "Bicep", key: "bicep" },
  { name: "Cuff", key: "cuff" },
];

const pantFields = [
  { name: "Waist", key: "waist" },
  { name: "Hip", key: "hip" },
  { name: "Thigh", key: "thigh" },
  { name: "Knee", key: "knee" },
  { name: "Bottom", key: "bottom" },
  { name: "Inseam", key: "inseam" },
  { name: "Outseam", key: "outseam" },
  { name: "Rise", key: "rise" },
];

function Measurements() {
  const [customers, setCustomers] = useState([]);
  const [records, setRecords] = useState([]);

  const [customerId, setCustomerId] = useState("");
  const [garment, setGarment] = useState("Shirt");
  const [unit, setUnit] = useState("inches");
  const [values, setValues] = useState({});

  const [editingRecordId, setEditingRecordId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fields = garment === "Shirt" ? shirtFields : pantFields;

  const selectedCustomer = customers.find(
    (customer) => customer._id === customerId
  );

  const loadData = async () => {
    try {
      const [customerResponse, measurementResponse] = await Promise.all([
        apiFetch(`${API_URL}/customers`),
        apiFetch(`${API_URL}/measurements`),
      ]);

      if (!customerResponse.ok || !measurementResponse.ok) {
        throw new Error("Unable to refresh measurement data.");
      }

      const customerData = await customerResponse.json();
      const measurementData = await measurementResponse.json();

      setCustomers(extractArray(customerData));
      setRecords(extractArray(measurementData));
    } catch (err) {
      setError(err.message || "Unable to refresh data.");
    }
  };

  useEffect(() => {
    let ignore = false;

    const fetchData = async () => {
      try {
        const [customerResponse, measurementResponse] = await Promise.all([
          apiFetch(`${API_URL}/customers`),
          apiFetch(`${API_URL}/measurements`),
        ]);

        if (!customerResponse.ok || !measurementResponse.ok) {
          throw new Error("Unable to load customers or measurements.");
        }

        const customerData = await customerResponse.json();
        const measurementData = await measurementResponse.json();

        if (!ignore) {
          setCustomers(extractArray(customerData));
          setRecords(extractArray(measurementData));
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Unable to load data.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchData();

    return () => {
      ignore = true;
    };
  }, []);

  const handleGarmentChange = (nextGarment) => {
    setGarment(nextGarment);
    setValues({});
  };

  const handleValueChange = (key, value) => {
    setValues((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const startEditing = (record, garmentType) => {
    if (record.status === "Approved") return;

    const garmentData = record[garmentType.toLowerCase()];
    if (!garmentData) return;

    const customer = record.customer;
    const recordCustomerId =
      typeof customer === "object" ? customer?._id : customer;

    const initialValues = {};
    const selectedFields =
      garmentType === "Shirt" ? shirtFields : pantFields;

    selectedFields.forEach((field) => {
      const measurement = garmentData[field.key];
      if (measurement) {
        initialValues[field.key] =
          measurement.inches ?? measurement.cm ?? "";
      }
    });

    setCustomerId(recordCustomerId || "");
    setGarment(garmentType);
    setUnit("inches");
    setValues(initialValues);
    setEditingRecordId(record._id);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEditing = () => {
    setEditingRecordId(null);
    setValues({});
    setError("");
    setSuccess("");
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedCustomer) {
      setError("Please select a customer.");
      return;
    }

    const incomplete = fields.some(
      (field) =>
        values[field.key] === undefined ||
        values[field.key] === "" ||
        Number(values[field.key]) <= 0
    );

    if (incomplete) {
      setError("Please enter all measurement values greater than zero.");
      return;
    }

    const measurementValues = {};

    fields.forEach((field) => {
      const value = Number(values[field.key]);

      measurementValues[field.key] =
        unit === "inches" ? { inches: value } : { cm: value };
    });

    const payload = {
      [garment.toLowerCase()]: measurementValues,
    };

    try {
      setSaving(true);

      const isEditing = Boolean(editingRecordId);
      const response = await apiFetch(
        isEditing
          ? `${API_URL}/measurements/${editingRecordId}`
          : `${API_URL}/measurements`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            isEditing ? payload : { ...payload, customer: customerId }
          ),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save measurements.");
      }

      setSuccess(
        isEditing
          ? "Measurements updated successfully. The record is now pending Admin review."
          : "Measurements saved successfully!"
      );
      setValues({});
      setEditingRecordId(null);

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save measurements.");
    } finally {
      setSaving(false);
    }
  };

  const customerRecords = records.filter((record) => {
    const recordCustomerId =
      typeof record.customer === "object"
        ? record.customer?._id
        : record.customer;

    return recordCustomerId === customerId;
  });

  const renderMeasurementValues = (measurementObject) => {
    if (!measurementObject) return null;

    return Object.entries(measurementObject).map(([key, value]) => {
      if (!value || typeof value !== "object") return null;

      return (
        <span key={key}>
          {key}:{" "}
          <strong>
            {value.inches ?? "-"} in / {value.cm ?? "-"} cm
          </strong>
        </span>
      );
    });
  };

  if (loading) {
    return (
      <div className="measurements-page">
        <p>Loading measurement data...</p>
      </div>
    );
  }

  return (
    <div className="measurements-page">
      <div className="measurements-heading">
        <div>
          <p className="measurements-eyebrow">TAILORING WORKSPACE</p>
          <h2>Measurements</h2>
          <p>Record and manage customer garment measurements.</p>
        </div>
      </div>

      <div className="measurement-info-card">
        <div className="measurement-info-icon">
          <Ruler size={23} />
        </div>
        <div>
          <span>Total Measurement Records</span>
          <h3>{records.length}</h3>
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

      <section className="measurement-form-card">
        <div className="measurement-section-heading">
          <div className="measurement-heading-icon">
            <ClipboardList size={20} />
          </div>
          <div>
            <h3>
              {editingRecordId
                ? `Edit ${garment} Measurements`
                : "New Measurement Record"}
            </h3>
            <p>
              {editingRecordId
                ? "Update the values and save them for Admin review."
                : "Select a customer and enter their measurements."}
            </p>
          </div>
        </div>

        {customers.length === 0 ? (
          <div className="measurement-empty">
            <UserRound size={32} />
            <h3>No customers available</h3>
            <p>Add a customer before recording measurements.</p>
          </div>
        ) : (
          <form onSubmit={handleSave}>
            <div className="measurement-selection-grid">
              <div className="measurement-field">
                <label>Select Customer *</label>
                <select
                  value={customerId}
                  onChange={(event) => setCustomerId(event.target.value)}
                  required
                  disabled={Boolean(editingRecordId)}
                >
                  <option value="">Choose a customer</option>
                  {customers.map((customer) => (
                    <option key={customer._id} value={customer._id}>
                      {customer.name} — {customer.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="measurement-field">
                <label>Garment Type *</label>
                <select
                  value={garment}
                  onChange={(event) => handleGarmentChange(event.target.value)}
                  disabled={Boolean(editingRecordId)}
                >
                  <option value="Shirt">Shirt</option>
                  <option value="Pant">Pant</option>
                </select>
              </div>

              <div className="measurement-field">
                <label>Measurement Unit *</label>
                <select
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                >
                  <option value="inches">Inches</option>
                  <option value="cm">Centimeters (cm)</option>
                </select>
              </div>
            </div>

            {selectedCustomer && (
              <div className="selected-customer">
                <UserRound size={19} />
                <div>
                  <strong>{selectedCustomer.name}</strong>
                  <span>{selectedCustomer.phone}</span>
                </div>
              </div>
            )}

            <div className="measurement-fields-heading">
              <Shirt size={19} />
              <div>
                <h3>{garment} Measurements</h3>
                <p>Enter each measurement in {unit}.</p>
              </div>
            </div>

            <div className="measurement-fields-grid">
              {fields.map((field) => (
                <div className="measurement-field" key={field.key}>
                  <label>{field.name} *</label>
                  <div className="measurement-input-wrapper">
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      placeholder="0.0"
                      value={values[field.key] ?? ""}
                      onChange={(event) =>
                        handleValueChange(field.key, event.target.value)
                      }
                      required
                    />
                    <span>{unit === "cm" ? "cm" : "in"}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="measurement-save-area">
              <p>
                <strong>Note:</strong> Measurements are saved in MongoDB. The
                backend automatically calculates the equivalent value in
                inches and centimeters.
              </p>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {editingRecordId && (
                  <button
                    type="button"
                    className="measurement-save-button"
                    onClick={cancelEditing}
                    disabled={saving}
                  >
                    <X size={17} />
                    Cancel
                  </button>
                )}

                <button
                  type="submit"
                  className="measurement-save-button"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving
                    ? "Saving..."
                    : editingRecordId
                      ? "Update Measurements"
                      : "Save Measurements"}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      <section className="measurement-history-card">
        <div className="measurement-history-heading">
          <div>
            <h3>Measurement History</h3>
            <p>
              {customerId
                ? `Records for ${selectedCustomer?.name || "selected customer"}`
                : "Select a customer to view their measurement history."}
            </p>
          </div>
        </div>

        {customerId && customerRecords.length > 0 ? (
          <div className="measurement-history-list">
            {customerRecords.map((record) => (
              <div className="measurement-record" key={record._id}>
                <div className="measurement-record-top">
                  <div>
                    <strong>
                      {record.shirt && record.pant
                        ? "Shirt + Pant"
                        : record.shirt
                          ? "Shirt"
                          : "Pant"}{" "}
                      — Version {record.version}
                    </strong>
                    <span>
                      {new Date(record.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </div>

                  <span className="measurement-pending">{record.status}</span>
                </div>

                <div className="measurement-record-values">
                  {renderMeasurementValues(record.shirt)}
                  {renderMeasurementValues(record.pant)}
                </div>

                {record.notes && <p>{record.notes}</p>}

                {record.status !== "Approved" && (
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      flexWrap: "wrap",
                      marginTop: "14px",
                    }}
                  >
                    {record.shirt && (
                      <button
                        type="button"
                        className="measurement-save-button"
                        onClick={() => startEditing(record, "Shirt")}
                        disabled={saving}
                      >
                        <Pencil size={15} />
                        Edit Shirt
                      </button>
                    )}

                    {record.pant && (
                      <button
                        type="button"
                        className="measurement-save-button"
                        onClick={() => startEditing(record, "Pant")}
                        disabled={saving}
                      >
                        <Pencil size={15} />
                        Edit Pant
                      </button>
                    )}
                  </div>
                )}

                {record.status === "Approved" && (
                  <p style={{ marginTop: "12px", color: "#8a6d4b" }}>
                    Approved measurements cannot be edited.
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="measurement-empty">
            <Ruler size={32} />
            <h3>No measurement history</h3>
            <p>
              {customerId
                ? "Save the first measurement record for this customer."
                : "Choose a customer above to see their previous records."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default Measurements;



