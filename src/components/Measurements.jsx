
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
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
import MeasurementJourney from "./MeasurementJourney";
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
  const shouldReduceMotion = useReducedMotion();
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
  const [fieldErrors, setFieldErrors] = useState({});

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

  const completedFieldCount = fields.filter((field) => {
    const value = values[field.key];
    return value !== undefined && String(value).trim() !== "";
  }).length;
  const requiredFieldCount = fields.filter(
    (field) => field.required !== false
  ).length;
  const measurementProgress = fields.length
    ? Math.round((completedFieldCount / fields.length) * 100)
    : 0;
  const missingRequiredFieldCount = fields.filter((field) => {
    const value = values[field.key];
    return (
      field.required !== false &&
      (value === undefined || String(value).trim() === "")
    );
  }).length;
  const invalidMeasurementCount = fields.filter((field) => {
    const value = values[field.key];
    if (value === undefined || String(value).trim() === "") return false;
    return !Number.isFinite(Number(value)) || Number(value) <= 0;
  }).length;
  const isReadyToSave =
    Boolean(selectedCustomer) &&
    (measurementMode !== "template" || Boolean(selectedTemplate)) &&
    fields.length > 0 &&
    missingRequiredFieldCount === 0 &&
    invalidMeasurementCount === 0;

  // Keep the standard measurement flow grouped without changing field keys,
  // order, payload shape, or the dynamic template schema.
  const measurementFieldGroups =
    measurementMode === "template"
      ? [
          {
            title: "Garment measurements",
            description:
              "Follow the template order and the instructions provided for each measurement.",
            fields,
          },
        ]
      : garment === "Shirt"
        ? [
            {
              title: "Body & fit",
              description: "Capture the core measurements for the shirt body.",
              fields: fields.slice(0, 4),
            },
            {
              title: "Sleeve & finishing",
              description:
                "Complete the sleeve and cuff measurements.",
              fields: fields.slice(4),
            },
          ]
        : [
            {
              title: "Waist, seat & leg shape",
              description:
                "Capture the waist, hip, and upper-leg measurements.",
              fields: fields.slice(0, 3),
            },
            {
              title: "Leg length & finishing",
              description:
                "Complete the knee, opening, inseam, outseam, and rise measurements.",
              fields: fields.slice(3),
            },
          ];

  // Display-only metrics derived from the records already loaded.
  const approvedRecordCount = records.filter(
    (record) => record.status === "Approved"
  ).length;
  const pendingRecordCount = records.filter(
    (record) => record.status === "Pending"
  ).length;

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
    setFieldErrors({});
  };

  // CHANGE MEASUREMENT MODE
  const handleModeChange = (nextMode) => {
    setMeasurementMode(nextMode);
    setValues({});
    setFieldErrors({});
    setSelectedTemplateId("");
    setError("");
  };

  // CHANGE MEASUREMENT VALUE
  const handleValueChange = (key, value) => {
    setValues((previous) => ({
      ...previous,
      [key]: value,
    }));
    setFieldErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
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
    setFieldErrors({});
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
    setFieldErrors({});
    setEditingRecordId(record._id);
    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // CANCEL EDITING
  const cancelEditing = () => {
    setEditingRecordId(null);
    setValues({});
    setFieldErrors({});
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

    // Validate every field so the tailor can correct all issues in one pass.
    const nextFieldErrors = {};

    fields.forEach((field) => {
      const value = values[field.key];
      const label = field.label || field.name;
      const isEmpty = value === undefined || String(value).trim() === "";

      if (isEmpty && field.required !== false) {
        nextFieldErrors[field.key] = `${label} is required.`;
      } else if (!isEmpty && (!Number.isFinite(Number(value)) || Number(value) <= 0)) {
        nextFieldErrors[field.key] = `${label} must be greater than zero.`;
      }
    });

    setFieldErrors(nextFieldErrors);

    if (Object.keys(nextFieldErrors).length > 0) {
      const firstInvalidField = fields.find((field) => nextFieldErrors[field.key]);
      setError(`Please review ${Object.keys(nextFieldErrors).length} measurement ${Object.keys(nextFieldErrors).length === 1 ? "field" : "fields"} highlighted below.`);
      window.requestAnimationFrame(() => {
        document.getElementById(`measurement-input-${firstInvalidField.key}`)?.focus();
      });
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
      setFieldErrors({});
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
      <motion.div
        className="measurements-heading"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.38, ease: "easeOut" }}
      >
        <div>
          <p className="measurements-eyebrow">ATELIER WORKSPACE / CLIENT FITTINGS</p>
          <h2>Measurements</h2>
          <p>Capture precise garment measurements and keep every fitting record in one considered workspace.</p>
        </div>
        <div className="measurements-heading-note">
          <span className="measurements-heading-note-dot" />
          <span>Measurement records</span>
        </div>
      </motion.div>

      <div className="measurement-overview-grid">
        <motion.div className="measurement-info-card measurement-overview-card measurement-overview-total" initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.38, delay: shouldReduceMotion ? 0 : 0.04 }}>
          <div className="measurement-info-icon"><Ruler size={21} /></div>
          <div><span>Total records</span><h3>{records.length}</h3><small>Saved measurement records</small></div>
        </motion.div>
        <motion.div className="measurement-info-card measurement-overview-card" initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.38, delay: shouldReduceMotion ? 0 : 0.09 }}>
          <div className="measurement-info-icon measurement-info-icon-pending"><ClipboardList size={20} /></div>
          <div><span>Pending review</span><h3>{pendingRecordCount}</h3><small>Awaiting approval</small></div>
        </motion.div>
        <motion.div className="measurement-info-card measurement-overview-card" initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.38, delay: shouldReduceMotion ? 0 : 0.14 }}>
          <div className="measurement-info-icon measurement-info-icon-approved"><ClipboardList size={20} /></div>
          <div><span>Approved</span><h3>{approvedRecordCount}</h3><small>Verified measurement records</small></div>
        </motion.div>
        <motion.div className="measurement-info-card measurement-overview-card" initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.38, delay: shouldReduceMotion ? 0 : 0.19 }}>
          <div className="measurement-info-icon"><UserRound size={20} /></div>
          <div><span>Client records</span><h3>{customers.length}</h3><small>Available customer profiles</small></div>
        </motion.div>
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

      <motion.section
        className="measurement-form-card"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.42, delay: shouldReduceMotion ? 0 : 0.12 }}
      >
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
                  onChange={(event) => {
                    setCustomerId(event.target.value);
                    setFieldErrors({});
                    setValues({});
                  }}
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
                      setFieldErrors({});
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
              <>
                <MeasurementJourney
                  customerSelected={Boolean(selectedCustomer)}
                  garmentSelected={measurementMode === "template" ? Boolean(selectedTemplate) : Boolean(garment)}
                  completedFieldCount={completedFieldCount}
                  totalFieldCount={fields.length}
                  requiredFieldCount={requiredFieldCount}
                  missingRequiredFieldCount={missingRequiredFieldCount}
                  invalidMeasurementCount={invalidMeasurementCount}
                  isReadyToSave={isReadyToSave}
                  shouldReduceMotion={shouldReduceMotion}
                />

                <div className="measurement-progress-panel" aria-live="polite">
                  <div className="measurement-progress-copy">
                    <div>
                      <strong>Measurement progress</strong>
                      <span>{completedFieldCount} of {fields.length} fields entered</span>
                    </div>
                    <strong className="measurement-progress-percent">{measurementProgress}%</strong>
                  </div>
                  <div
                    className="measurement-progress-track"
                    role="progressbar"
                    aria-label="Measurement fields completed"
                    aria-valuemin={0}
                    aria-valuemax={fields.length}
                    aria-valuenow={completedFieldCount}
                  >
                    <motion.div
                      className="measurement-progress-fill"
                      initial={false}
                      animate={{ width: `${measurementProgress}%` }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: "easeOut" }}
                    />
                  </div>
                  <small>{requiredFieldCount} required fields · {unit === "cm" ? "Centimeters" : "Inches"}</small>
                </div>

                <div className="measurement-field-groups">
                  {measurementFieldGroups.map((group, groupIndex) => (
                    group.fields.length > 0 && (
                      <section
                        className="measurement-field-group"
                        key={group.title}
                        aria-labelledby={`measurement-group-${groupIndex}`}
                      >
                        <div className="measurement-field-group-heading">
                          <div>
                            <h4 id={`measurement-group-${groupIndex}`}>
                              {group.title}
                            </h4>
                            <p>{group.description}</p>
                          </div>
                          <span>
                            {group.fields.length}{" "}
                            {group.fields.length === 1 ? "field" : "fields"}
                          </span>
                        </div>

                        <div className="measurement-fields-grid">
                          {group.fields.map((field, index) => (
                            <motion.div
                              className={`measurement-field measurement-entry-field${fieldErrors[field.key] ? " has-field-error" : ""}`}
                              key={field.key}
                              initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: shouldReduceMotion ? 0 : 0.24, delay: shouldReduceMotion ? 0 : Math.min(index * 0.025, 0.25) }}
                            >
                              <label htmlFor={`measurement-input-${field.key}`}>
                                {field.label || field.name}
                                {field.required !== false && " *"}
                              </label>

                              <div className="measurement-input-wrapper">
                                <input
                                  id={`measurement-input-${field.key}`}
                                  type="number"
                                  min="0"
                                  step="0.1"
                                  inputMode="decimal"
                                  placeholder="0.0"
                                  value={values[field.key] ?? ""}
                                  onChange={(event) => {
                                    const nextValue = event.target.value;
                                    if (nextValue !== "" && Number(nextValue) < 0) {
                                      setFieldErrors((previous) => ({
                                        ...previous,
                                        [field.key]: `${field.label || field.name} cannot be negative.`,
                                      }));
                                      return;
                                    }
                                    handleValueChange(field.key, nextValue);
                                  }}
                                  onKeyDown={(event) => {
                                    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                                    const measurementInputs = Array.from(
                                      document.querySelectorAll(".measurement-entry-field input[type='number']:not(:disabled)")
                                    );
                                    const currentIndex = measurementInputs.indexOf(event.currentTarget);
                                    const nextIndex = event.key === "ArrowRight" ? currentIndex + 1 : currentIndex - 1;
                                    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= measurementInputs.length) return;
                                    event.preventDefault();
                                    measurementInputs[nextIndex].focus();
                                    measurementInputs[nextIndex].select();
                                  }}
                                  aria-required={field.required !== false}
                                  aria-invalid={Boolean(fieldErrors[field.key])}
                                  aria-describedby={fieldErrors[field.key] ? `measurement-error-${field.key}` : field.instructions ? `measurement-help-${field.key}` : undefined}
                                />

                                <span>{unit === "cm" ? "cm" : "in"}</span>
                              </div>

                              {fieldErrors[field.key] && (
                                <small className="measurement-inline-error" id={`measurement-error-${field.key}`}>
                                  {fieldErrors[field.key]}
                                </small>
                              )}

                              {field.instructions && (
                                <small className="measurement-field-instructions" id={`measurement-help-${field.key}`}>
                                  {field.instructions}
                                </small>
                              )}
                            </motion.div>
                          ))}
                        </div>
                      </section>
                    )
                  ))}
                </div>
              </>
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

            <div className="measurement-review-strip" aria-live="polite">
              <div>
                <span>Customer</span>
                <strong>{selectedCustomer?.name || "No customer selected"}</strong>
              </div>
              <div>
                <span>Garment</span>
                <strong>
                  {measurementMode === "template"
                    ? selectedTemplate?.garmentName || "Choose a template"
                    : garment}
                </strong>
              </div>
              <div>
                <span>Completion</span>
                <strong>{completedFieldCount} / {fields.length} fields · {measurementProgress}%</strong>
              </div>
              <div>
                <span>Save readiness</span>
                <strong className={isReadyToSave ? "measurement-ready-text" : "measurement-incomplete-text"}>
                  {isReadyToSave
                    ? "Ready to save"
                    : !selectedCustomer
                      ? "Select a customer"
                      : invalidMeasurementCount > 0
                      ? `${invalidMeasurementCount} invalid ${invalidMeasurementCount === 1 ? "value" : "values"}`
                      : missingRequiredFieldCount > 0
                        ? `${missingRequiredFieldCount} required ${missingRequiredFieldCount === 1 ? "field" : "fields"} remaining`
                        : "Choose a garment"}
                </strong>
              </div>
              <div>
                <span>Unit</span>
                <strong>{unit === "cm" ? "Centimeters" : "Inches"}</strong>
              </div>
            </div>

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
      </motion.section>

      <motion.section
        className="measurement-history-card"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.42, delay: shouldReduceMotion ? 0 : 0.18 }}
      >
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
      </motion.section>
    </div>
  );
}

export default Measurements;
