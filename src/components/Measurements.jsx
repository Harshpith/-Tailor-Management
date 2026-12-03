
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
const SERVER_URL = "http://localhost:5001";

// Uploaded reference images are stored and served by the backend.
// Convert relative upload paths into complete backend URLs.
const getImageSource = (url) => {
  if (!url) return "";

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `${SERVER_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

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

  // GARMENT TEMPLATE STATE
  const [templates, setTemplates] = useState([]);
 const [templatesLoading, setTemplatesLoading] = useState(true);
  const [templateError, setTemplateError] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [measurementMode, setMeasurementMode] = useState("standard");

  // MEASUREMENT FORM STATE
  const [customerId, setCustomerId] = useState("");
  const [garment, setGarment] = useState("Shirt");
  const [unit, setUnit] = useState("inches");
  const [values, setValues] = useState({});

  // GENERAL STATE
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedTemplate = templates.find(
    (template) => template._id === selectedTemplateId
  );

  const fields =
    measurementMode === "template"
      ? (selectedTemplate?.fields || [])
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
      : garment === "Shirt"
        ? shirtFields
        : pantFields;

  const selectedCustomer = customers.find(
    (customer) => customer._id === customerId
  );

  // LOAD CUSTOMERS, MEASUREMENTS AND GARMENT TEMPLATES
  const loadData = async () => {
    try {
      const [customerResponse, measurementResponse, templateResponse] =
        await Promise.all([
          apiFetch(`${API_URL}/customers`),
          apiFetch(`${API_URL}/measurements`),
          apiFetch(`${API_URL}/garment-templates`),
        ]);

      const [customerData, measurementData, templateData] =
        await Promise.all([
          customerResponse.json(),
          measurementResponse.json(),
          templateResponse.json(),
        ]);

      if (!customerResponse.ok || !measurementResponse.ok) {
        throw new Error("Unable to refresh customer or measurement data.");
      }

      if (!templateResponse.ok) {
        throw new Error(
          templateData.message || "Unable to load garment templates."
        );
      }

      setCustomers(extractArray(customerData));
      setRecords(extractArray(measurementData));
      setTemplates(extractArray(templateData));
      setTemplateError("");
    } catch (err) {
      setError(err.message || "Unable to refresh data.");
    }
  };

  // INITIAL DATA LOADING
  useEffect(() => {
    let ignore = false;

    const fetchData = async () => {
      try {
        const [customerResponse, measurementResponse, templateResponse] =
          await Promise.all([
            apiFetch(`${API_URL}/customers`),
            apiFetch(`${API_URL}/measurements`),
            apiFetch(`${API_URL}/garment-templates`),
          ]);

        const [customerData, measurementData, templateData] =
          await Promise.all([
            customerResponse.json(),
            measurementResponse.json(),
            templateResponse.json(),
          ]);

        if (!customerResponse.ok || !measurementResponse.ok) {
          throw new Error("Unable to load customers or measurements.");
        }

        if (!templateResponse.ok) {
          throw new Error(
            templateData.message || "Unable to load garment templates."
          );
        }

        if (!ignore) {
          setCustomers(extractArray(customerData));
          setRecords(extractArray(measurementData));
          setTemplates(extractArray(templateData));
          setTemplateError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Unable to load data.");
        }
      } finally {
  if (!ignore) {
    setLoading(false);
    setTemplatesLoading(false);
  }
}
    };

    fetchData();

    return () => {
      ignore = true;
    };
  }, []);

  // CHANGE GARMENT TYPE
  const handleGarmentChange = (nextGarment) => {
    setGarment(nextGarment);
    setValues({});
  };

  // CHANGE MEASUREMENT MODE
  const handleModeChange = (nextMode) => {
    setMeasurementMode(nextMode);
    setValues({});
    setSelectedTemplateId("");
    setError("");
  };

  // CHANGE MEASUREMENT VALUE
  const handleValueChange = (key, value) => {
    setValues((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // EDIT EXISTING SHIRT OR PANT MEASUREMENTS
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
    setMeasurementMode("standard");
    setSelectedTemplateId("");
    setGarment(garmentType);
    setUnit("inches");
    setValues(initialValues);
    setEditingRecordId(record._id);
    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // EDIT EXISTING TEMPLATE MEASUREMENTS
  const startEditingTemplate = (record) => {
    if (record.status === "Approved") return;

    const templateId =
      typeof record.template === "object"
        ? record.template?._id
        : record.template;

    if (!templateId) {
      setError("The original garment template could not be identified.");
      return;
    }

    const template = templates.find(
      (item) => item._id === templateId
    );

    if (!template) {
      setError(
        "The original template is unavailable or inactive. You can still view this measurement record."
      );
      return;
    }

    const customer = record.customer;
    const recordCustomerId =
      typeof customer === "object" ? customer?._id : customer;

    const initialValues = {};

    (record.customMeasurements || []).forEach((measurement) => {
      initialValues[measurement.key] =
        measurement.inches ?? measurement.cm ?? "";
    });

    setCustomerId(recordCustomerId || "");
    setMeasurementMode("template");
    setSelectedTemplateId(templateId);
    setUnit("inches");
    setValues(initialValues);
    setEditingRecordId(record._id);
    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // CANCEL EDITING
  const cancelEditing = () => {
    setEditingRecordId(null);
    setValues({});
    setSelectedTemplateId("");
    setMeasurementMode("standard");
    setGarment("Shirt");
    setError("");
    setSuccess("");
  };

  // SAVE MEASUREMENTS
  const handleSave = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedCustomer) {
      setError("Please select a customer.");
      return;
    }

    if (measurementMode === "template" && !selectedTemplate) {
      setError("Please select a garment template.");
      return;
    }

    if (fields.length === 0) {
      setError("The selected garment has no measurement fields.");
      return;
    }

    // Validate required and optional fields
    const invalidField = fields.find((field) => {
      const value = values[field.key];

      if (value === undefined || value === "") {
        return Boolean(field.required);
      }

      return !Number.isFinite(Number(value)) || Number(value) <= 0;
    });

    if (invalidField) {
      setError(
        invalidField.required
          ? `Please enter ${invalidField.label || invalidField.name}.`
          : `${invalidField.label || invalidField.name} must be greater than zero.`
      );
      return;
    }

    let payload;

    if (measurementMode === "template") {
      const customMeasurements = fields
        .filter(
          (field) =>
            values[field.key] !== undefined &&
            values[field.key] !== ""
        )
        .map((field) => ({
          key: field.key,
          label: field.label,
          ...(unit === "inches"
            ? { inches: Number(values[field.key]) }
            : { cm: Number(values[field.key]) }),
        }));

      payload = {
        template: selectedTemplateId,
        customMeasurements,
      };
    } else {
      const measurementValues = {};

      fields.forEach((field) => {
        const value = Number(values[field.key]);

        measurementValues[field.key] =
          unit === "inches" ? { inches: value } : { cm: value };
      });

      payload = {
        [garment.toLowerCase()]: measurementValues,
      };
    }

    try {
      setSaving(true);

      const isEditing = Boolean(editingRecordId);

      const requestPayload = isEditing
        ? payload
        : { ...payload, customer: customerId };

      const response = await apiFetch(
        isEditing
          ? `${API_URL}/measurements/${editingRecordId}`
          : `${API_URL}/measurements`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestPayload),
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
      setSelectedTemplateId("");
      setMeasurementMode("standard");
      setGarment("Shirt");

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save measurements.");
    } finally {
      setSaving(false);
    }
  };

  // FILTER CUSTOMER MEASUREMENT HISTORY
  const customerRecords = records.filter((record) => {
    const recordCustomerId =
      typeof record.customer === "object"
        ? record.customer?._id
        : record.customer;

    return recordCustomerId === customerId;
  });

  // DISPLAY FIXED SHIRT OR PANT MEASUREMENT VALUES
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

  // DISPLAY DYNAMIC TEMPLATE MEASUREMENT VALUES
  const renderCustomMeasurementValues = (record) => {
    const snapshotFields = record.templateSnapshot?.fields || [];

    return (record.customMeasurements || []).map((measurement) => {
      const snapshotField = snapshotFields.find(
        (field) => field.key === measurement.key
      );

      return (
        <span key={measurement.key}>
          {snapshotField?.label || measurement.label || measurement.key}:{" "}
          <strong>
            {measurement.inches ?? "-"} in /{" "}
            {measurement.cm ?? "-"} cm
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

      {templateError && (
        <p role="alert" style={{ color: "#b42318" }}>
          Template loading error: {templateError}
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
                ? "Edit Measurements"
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
                <label>Measurement Type *</label>

                <select
                  value={measurementMode}
                  onChange={(event) => handleModeChange(event.target.value)}
                  disabled={Boolean(editingRecordId)}
                >
                  <option value="standard">Standard Shirt / Pant</option>
                  <option value="template">Garment Template</option>
                </select>
              </div>

              {measurementMode === "standard" ? (
                <div className="measurement-field">
                  <label>Garment Type *</label>

                  <select
                    value={garment}
                    onChange={(event) =>
                      handleGarmentChange(event.target.value)
                    }
                    disabled={Boolean(editingRecordId)}
                  >
                    <option value="Shirt">Shirt</option>
                    <option value="Pant">Pant</option>
                  </select>
                </div>
              ) : (
                <div className="measurement-field">
                  <label>Select Garment Template *</label>

                  <select
                    value={selectedTemplateId}
                    onChange={(event) => {
                      setSelectedTemplateId(event.target.value);
                      setValues({});
                    }}
                    required
                    disabled={Boolean(editingRecordId) || templatesLoading}
                  >
                    <option value="">
                      {templatesLoading
                        ? "Loading templates..."
                        : "Choose a garment template"}
                    </option>

                    {templates.map((template) => (
                      <option key={template._id} value={template._id}>
                        {template.garmentName} — {template.targetGroup}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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

            {measurementMode === "template" && selectedTemplate && (
              <div className="measurement-template-details">
                <h3>{selectedTemplate.garmentName}</h3>

                <p>
                  {selectedTemplate.category} ·{" "}
                  {selectedTemplate.targetGroup} ·{" "}
                  {selectedTemplate.fitType || "Standard Fit"}
                </p>

                {selectedTemplate.description && (
                  <p>{selectedTemplate.description}</p>
                )}
              </div>
            )}

            <div className="measurement-fields-heading">
              <Shirt size={19} />

              <div>
                <h3>
                  {measurementMode === "template"
                    ? selectedTemplate?.garmentName || "Garment Measurements"
                    : `${garment} Measurements`}
                </h3>

                <p>Enter each measurement in {unit}.</p>
              </div>
            </div>

            {fields.length > 0 ? (
              <div className="measurement-fields-grid">
                {fields.map((field) => (
                  <div className="measurement-field" key={field.key}>
                    <label>
                      {field.label || field.name}
                      {field.required !== false && " *"}
                    </label>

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
                        required={field.required !== false}
                      />

                      <span>{unit === "cm" ? "cm" : "in"}</span>
                    </div>

                    {field.instructions && (
                      <small className="measurement-field-instructions">
                        {field.instructions}
                      </small>
                    )}
                  </div>
                ))}
              </div>
            ) : measurementMode === "template" ? (
              <div className="measurement-empty">
                <Ruler size={28} />
                <p>
                  {selectedTemplate
                    ? "This template does not have any measurement fields."
                    : "Select a garment template to load its measurement fields."}
                </p>
              </div>
            ) : null}

            {measurementMode === "template" &&
              selectedTemplate?.referenceImages?.length > 0 && (
                <div className="measurement-reference-images">
                  <h3>Measurement Reference Guide</h3>

                  <div className="measurement-reference-grid">
                    {selectedTemplate.referenceImages.map((reference, index) => (
                      <div
                        className="measurement-reference-item"
                        key={`${reference.url}-${index}`}
                      >
                        {reference.url && (
                          <img
                            src={getImageSource(reference.url)}
                            alt={reference.title || "Measurement reference"}
                          />
                        )}

                        <strong>{reference.title || reference.view}</strong>

                        {reference.instructions && (
                          <p>{reference.instructions}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            <div className="measurement-save-area">
              <p>
                <strong>Note:</strong> Measurements are saved in MongoDB.
                The backend automatically calculates the equivalent value
                in inches and centimeters.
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
                  disabled={
                    saving ||
                    (measurementMode === "template" &&
                      (!selectedTemplate || fields.length === 0))
                  }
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
            {customerRecords.map((record) => {
              const isTemplateRecord = Boolean(
                record.templateSnapshot || record.template
              );

              const recordTitle = isTemplateRecord
                ? record.templateSnapshot?.garmentName || "Custom Garment"
                : record.shirt && record.pant
                  ? "Shirt + Pant"
                  : record.shirt
                    ? "Shirt"
                    : "Pant";

              return (
                <div className="measurement-record" key={record._id}>
                  <div className="measurement-record-top">
                    <div>
                      <strong>
                        {recordTitle} — Version {record.version}
                      </strong>

                      <span>
                        {new Date(record.createdAt).toLocaleDateString(
                          "en-IN"
                        )}
                      </span>
                    </div>

                    <span className="measurement-pending">
                      {record.status}
                    </span>
                  </div>

                  {isTemplateRecord && (
                    <p className="measurement-record-category">
                      {record.templateSnapshot?.category} ·{" "}
                      {record.templateSnapshot?.targetGroup} ·{" "}
                      {record.templateSnapshot?.fitType}
                    </p>
                  )}

                  <div className="measurement-record-values">
                    {renderMeasurementValues(record.shirt)}
                    {renderMeasurementValues(record.pant)}
                    {renderCustomMeasurementValues(record)}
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
                      {isTemplateRecord ? (
                        <button
                          type="button"
                          className="measurement-save-button"
                          onClick={() => startEditingTemplate(record)}
                          disabled={saving}
                        >
                          <Pencil size={15} />
                          Edit Measurements
                        </button>
                      ) : (
                        <>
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
                        </>
                      )}
                    </div>
                  )}

                  {record.status === "Approved" && (
                    <p style={{ marginTop: "12px", color: "#8a6d4b" }}>
                      Approved measurements cannot be edited.
                    </p>
                  )}
                </div>
              );
            })}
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
