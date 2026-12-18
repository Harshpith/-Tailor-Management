
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Power,
  X,
  Save,
  Trash2,
  Shirt,
  Image as ImageIcon,
  AlertCircle,
  CheckCircle2,
  Ruler,
  Upload,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { apiFetch } from "../utils/api";
import "./GarmentTemplates.css";

const API_URL = "http://localhost:5001/api";
const SERVER_URL = "http://localhost:5001";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const CATEGORY_SUGGESTIONS = [
  "Formal & Western",
  "Indian & Ethnic",
  "Casual Wear",
  "Women's Wear",
  "Children's Wear",
  "Custom",
];

const GROUP_OPTIONS = ["Men", "Women", "Children", "Unisex"];
const FIT_OPTIONS = ["Regular", "Slim", "Custom"];
const IMAGE_VIEWS = ["Front", "Back", "Side", "Detail"];

const createEmptyField = (sortOrder) => ({
  key: "",
  label: "",
  instructions: "",
  required: true,
  sortOrder,
});

const createEmptyImage = () => ({
  title: "",
  url: "",
  view: "Front",
  instructions: "",
  measurementKeys: [],
});

const createEmptyForm = () => ({
  category: "Formal & Western",
  garmentName: "",
  targetGroup: "Men",
  fitType: "Regular",
  description: "",
  fields: [createEmptyField(1)],
  referenceImages: [],
});

function createFormFromTemplate(template) {
  return {
    category: template.category || "Formal & Western",
    garmentName: template.garmentName || "",
    targetGroup: template.targetGroup || "Men",
    fitType: template.fitType || "Regular",
    description: template.description || "",
    fields: (template.fields || []).map((field, index) => ({
      key: field.key || "",
      label: field.label || "",
      instructions: field.instructions || "",
      required: field.required !== false,
      sortOrder: field.sortOrder ?? index + 1,
    })),
    referenceImages: (template.referenceImages || []).map((image) => ({
      title: image.title || "",
      url: image.url || "",
      view: image.view || "Front",
      instructions: image.instructions || "",
      measurementKeys: image.measurementKeys || [],
    })),
  };
}

function createFieldKey(label) {
  const words = label
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/);

  return words
    .map((word, index) =>
      index === 0
        ? word.charAt(0).toLowerCase() + word.slice(1)
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join("");
}

function getImageSource(url) {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  return `${SERVER_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

function GarmentTemplates() {
  const shouldReduceMotion = useReducedMotion();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImageIndex, setUploadingImageIndex] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [groupFilter, setGroupFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState(createEmptyForm);

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch(`${API_URL}/garment-templates`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to load garment templates."
        );
      }

      setTemplates(result.data || []);
    } catch (err) {
      setError(err.message || "Unable to load garment templates.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTemplates();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchTemplates]);

  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        templates.map((template) => template.category).filter(Boolean)
      ),
    ],
    [templates]
  );

  const filteredTemplates = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return templates.filter((template) => {
      const matchesSearch =
        !searchValue ||
        template.garmentName?.toLowerCase().includes(searchValue) ||
        template.category?.toLowerCase().includes(searchValue) ||
        template.description?.toLowerCase().includes(searchValue);

      const matchesCategory =
        categoryFilter === "All" ||
        template.category === categoryFilter;

      const matchesGroup =
        groupFilter === "All" ||
        template.targetGroup === groupFilter;

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && template.isActive !== false) ||
        (statusFilter === "Inactive" && template.isActive === false);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesGroup &&
        matchesStatus
      );
    });
  }, [templates, search, categoryFilter, groupFilter, statusFilter]);

  const activeCount = templates.filter(
    (template) => template.isActive !== false
  ).length;

  const inactiveCount = templates.length - activeCount;

  const resetForm = () => {
    setForm(createEmptyForm());
    setEditingId(null);
    setShowForm(false);
    setUploadingImageIndex(null);
  };

  const openCreateForm = () => {
    setMessage("");
    setError("");
    setForm(createEmptyForm());
    setEditingId(null);
    setUploadingImageIndex(null);
    setShowForm(true);
  };

  const openEditForm = (template) => {
    setMessage("");
    setError("");
    setForm(createFormFromTemplate(template));
    setEditingId(template._id);
    setUploadingImageIndex(null);
    setShowForm(true);
  };

  const updateFormField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const updateMeasurementField = (index, name, value) => {
    setForm((previous) => ({
      ...previous,
      fields: previous.fields.map((field, fieldIndex) => {
        if (fieldIndex !== index) return field;

        const updatedField = {
          ...field,
          [name]: value,
        };

        if (name === "label") {
          updatedField.key = createFieldKey(value);
        }

        return updatedField;
      }),
    }));
  };

  const addMeasurementField = () => {
    setForm((previous) => ({
      ...previous,
      fields: [
        ...previous.fields,
        createEmptyField(previous.fields.length + 1),
      ],
    }));
  };

  const removeMeasurementField = (index) => {
    setForm((previous) => ({
      ...previous,
      fields: previous.fields
        .filter((_, fieldIndex) => fieldIndex !== index)
        .map((field, fieldIndex) => ({
          ...field,
          sortOrder: fieldIndex + 1,
        })),
    }));
  };

  const addReferenceImage = () => {
    setForm((previous) => ({
      ...previous,
      referenceImages: [
        ...previous.referenceImages,
        createEmptyImage(),
      ],
    }));
  };

  const updateReferenceImage = (index, name, value) => {
    setForm((previous) => ({
      ...previous,
      referenceImages: previous.referenceImages.map((image, imageIndex) =>
        imageIndex === index
          ? { ...image, [name]: value }
          : image
      ),
    }));
  };

  const removeReferenceImage = (index) => {
    setForm((previous) => ({
      ...previous,
      referenceImages: previous.referenceImages.filter(
        (_, imageIndex) => imageIndex !== index
      ),
    }));
  };

  const handleImageUpload = async (index, file) => {
    if (!file) return;

    setError("");
    setMessage("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please choose a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size must be 5 MB or smaller.");
      return;
    }

    try {
      setUploadingImageIndex(index);

      const imageData = new FormData();
      imageData.append("image", file);

      const response = await apiFetch(
        `${API_URL}/garment-templates/upload`,
        {
          method: "POST",
          body: imageData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to upload reference image."
        );
      }

      const uploadedUrl = result.data?.url;

      if (!uploadedUrl) {
        throw new Error("The server did not return an image URL.");
      }

      setForm((previous) => ({
        ...previous,
        referenceImages: previous.referenceImages.map(
          (image, imageIndex) =>
            imageIndex === index
              ? {
                  ...image,
                  url: uploadedUrl,
                  title:
                    image.title.trim() ||
                    file.name.replace(/\.[^/.]+$/, ""),
                }
              : image
        ),
      }));

      setMessage("Reference image uploaded successfully.");
    } catch (err) {
      setError(err.message || "Unable to upload reference image.");
    } finally {
      setUploadingImageIndex(null);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (uploadingImageIndex !== null) {
      setError("Please wait until the image upload finishes.");
      return;
    }

    if (!form.garmentName.trim()) {
      setError("Please enter a garment name.");
      return;
    }

    if (!form.category.trim()) {
      setError("Please enter a garment category.");
      return;
    }

    if (form.fields.length === 0) {
      setError("Add at least one measurement field.");
      return;
    }

    const cleanedFields = form.fields.map((field, index) => ({
      key: field.key.trim(),
      label: field.label.trim(),
      instructions: field.instructions.trim(),
      required: field.required,
      sortOrder: index + 1,
    }));

    if (cleanedFields.some((field) => !field.label || !field.key)) {
      setError("Every measurement field needs a valid label.");
      return;
    }

    const fieldKeys = cleanedFields.map((field) => field.key);

    if (new Set(fieldKeys).size !== fieldKeys.length) {
      setError("Measurement field keys must be unique.");
      return;
    }

    const invalidKey = fieldKeys.find(
      (key) => !/^[a-z][a-zA-Z0-9]*$/.test(key)
    );

    if (invalidKey) {
      setError(
        "Measurement field keys must start with a lowercase letter and contain only letters or numbers."
      );
      return;
    }

    const cleanedImages = form.referenceImages
      .filter((image) => image.title.trim() || image.url.trim())
      .map((image) => ({
        title: image.title.trim(),
        url: image.url.trim(),
        view: image.view,
        instructions: image.instructions.trim(),
        measurementKeys: image.measurementKeys,
      }));

    if (
      cleanedImages.some((image) => !image.title || !image.url)
    ) {
      setError(
        "Each reference image needs a title and an uploaded image or image URL."
      );
      return;
    }

    const payload = {
      category: form.category.trim(),
      garmentName: form.garmentName.trim(),
      targetGroup: form.targetGroup,
      fitType: form.fitType,
      description: form.description.trim(),
      fields: cleanedFields,
      referenceImages: cleanedImages,
    };

    try {
      setSaving(true);

      const response = await apiFetch(
        editingId
          ? `${API_URL}/garment-templates/${editingId}`
          : `${API_URL}/garment-templates`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to save garment template."
        );
      }

      setMessage(
        editingId
          ? "Garment template updated successfully."
          : "Garment template created successfully."
      );

      resetForm();
      await fetchTemplates();
    } catch (err) {
      setError(err.message || "Unable to save garment template.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (template) => {
    const nextStatus = template.isActive === false;

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} "${template.garmentName}"?`
    );

    if (!confirmed) return;

    setMessage("");
    setError("");

    try {
      const response = await apiFetch(
        `${API_URL}/garment-templates/${template._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ isActive: nextStatus }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to update template status."
        );
      }

      setMessage(
        `${template.garmentName} has been ${
          nextStatus ? "activated" : "deactivated"
        }.`
      );

      await fetchTemplates();
    } catch (err) {
      setError(err.message || "Unable to update template status.");
    }
  };

  return (
    <motion.section className="garment-templates-page" initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}>
      <div className="garment-page-heading">
        <div>
          <div className="garment-heading-eyebrow">
            TEMPLATE LIBRARY
          </div>
          <h1>Garment Templates</h1>
          <p>
            Create and manage reusable garment measurement templates
            for your tailoring business.
          </p>
        </div>

        <button
          type="button"
          className="garment-primary-button"
          onClick={openCreateForm}
        >
          <Plus size={18} />
          Add Template
        </button>
      </div>

      {message && (
        <div className="garment-alert garment-alert-success">
          <CheckCircle2 size={18} />
          <span>{message}</span>
          <button type="button" onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="garment-alert garment-alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="garment-template-stats">
        <div className="garment-stat-card">
          <span>Total templates</span>
          <strong>{templates.length}</strong>
          <Shirt size={21} />
        </div>

        <div className="garment-stat-card">
          <span>Active templates</span>
          <strong>{activeCount}</strong>
          <CheckCircle2 size={21} />
        </div>

        <div className="garment-stat-card">
          <span>Inactive templates</span>
          <strong>{inactiveCount}</strong>
          <Power size={21} />
        </div>
      </div>

      <div className="garment-template-toolbar">
        <div className="garment-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search garment templates..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === "All" ? "All categories" : category}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by customer group"
          value={groupFilter}
          onChange={(event) => setGroupFilter(event.target.value)}
        >
          <option value="All">All groups</option>
          {GROUP_OPTIONS.map((group) => (
            <option key={group} value={group}>
              {group}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <button
          type="button"
          className="garment-refresh-button"
          onClick={fetchTemplates}
          disabled={loading}
          title="Refresh templates"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {loading ? (
        <div className="garment-empty-state">
          <RefreshCw size={25} className="garment-loading-icon" />
          <p>Loading garment templates...</p>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="garment-empty-state">
          <Shirt size={34} />
          <h3>No garment templates found</h3>
          <p>
            {templates.length === 0
              ? "Create your first reusable garment measurement template."
              : "Try changing your search or filters."}
          </p>
          {templates.length === 0 && (
            <button
              type="button"
              className="garment-primary-button"
              onClick={openCreateForm}
            >
              <Plus size={17} />
              Create first template
            </button>
          )}
        </div>
      ) : (
        <div className="garment-template-grid">
          {filteredTemplates.map((template) => (
            <article
              className="garment-template-card"
              key={template._id}
            >
              <div className="garment-card-top">
                <div className="garment-card-icon">
                  <Shirt size={22} />
                </div>

                <span
                  className={`garment-status ${
                    template.isActive === false
                      ? "garment-status-inactive"
                      : "garment-status-active"
                  }`}
                >
                  {template.isActive === false ? "Inactive" : "Active"}
                </span>
              </div>

              <div className="garment-card-category">
                {template.category}
              </div>

              <h3>{template.garmentName}</h3>

              <p className="garment-card-description">
                {template.description ||
                  "No description has been added."}
              </p>

              <div className="garment-card-tags">
                <span>{template.targetGroup}</span>
                <span>{template.fitType || "Regular"}</span>
              </div>

              <div className="garment-card-details">
                <span>
                  <Ruler size={15} />
                  {template.fields?.length || 0} measurement fields
                </span>
                <span>
                  <ImageIcon size={15} />
                  {template.referenceImages?.length || 0} reference images
                </span>
              </div>

              <div className="garment-card-actions">
                <button
                  type="button"
                  className="garment-edit-button"
                  onClick={() => openEditForm(template)}
                >
                  <Pencil size={15} />
                  Edit
                </button>

                <button
                  type="button"
                  className="garment-status-button"
                  onClick={() => handleToggleStatus(template)}
                >
                  <Power size={15} />
                  {template.isActive === false
                    ? "Activate"
                    : "Deactivate"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showForm && (
        <div
          className="garment-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving &&
              uploadingImageIndex === null
            ) {
              resetForm();
            }
          }}
        >
          <div
            className="garment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="garment-form-title"
          >
            <div className="garment-modal-header">
              <div>
                <span className="garment-heading-eyebrow">
                  TEMPLATE CONFIGURATION
                </span>
                <h2 id="garment-form-title">
                  {editingId ? "Edit Template" : "Create Garment Template"}
                </h2>
                <p>
                  Define the garment details and its measurement fields.
                </p>
              </div>

              <button
                type="button"
                className="garment-modal-close"
                onClick={resetForm}
                disabled={saving || uploadingImageIndex !== null}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="garment-modal-body">
                <div className="garment-form-section">
                  <h3>Basic information</h3>

                  <div className="garment-form-grid">
                    <label className="garment-form-group">
                      <span>Garment name *</span>
                      <input
                        type="text"
                        value={form.garmentName}
                        onChange={(event) =>
                          updateFormField("garmentName", event.target.value)
                        }
                        placeholder="e.g. Formal Shirt"
                        required
                      />
                    </label>

                    <label className="garment-form-group">
                      <span>Category *</span>
                      <input
                        type="text"
                        list="garment-category-options"
                        value={form.category}
                        onChange={(event) =>
                          updateFormField("category", event.target.value)
                        }
                        placeholder="Enter garment category"
                        required
                      />
                      <datalist id="garment-category-options">
                        {CATEGORY_SUGGESTIONS.map((category) => (
                          <option key={category} value={category} />
                        ))}
                      </datalist>
                    </label>

                    <label className="garment-form-group">
                      <span>Customer group *</span>
                      <select
                        value={form.targetGroup}
                        onChange={(event) =>
                          updateFormField("targetGroup", event.target.value)
                        }
                      >
                        {GROUP_OPTIONS.map((group) => (
                          <option key={group} value={group}>
                            {group}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="garment-form-group">
                      <span>Fit type</span>
                      <select
                        value={form.fitType}
                        onChange={(event) =>
                          updateFormField("fitType", event.target.value)
                        }
                      >
                        {FIT_OPTIONS.map((fit) => (
                          <option key={fit} value={fit}>
                            {fit}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="garment-form-group garment-full-width">
                    <span>Description</span>
                    <textarea
                      rows={3}
                      value={form.description}
                      onChange={(event) =>
                        updateFormField("description", event.target.value)
                      }
                      placeholder="Describe this garment template..."
                    />
                  </label>
                </div>

                <div className="garment-form-section">
                  <div className="garment-section-heading">
                    <div>
                      <h3>Measurement fields</h3>
                      <p>
                        Add every measurement needed to tailor this garment.
                        Values are recorded in inches and centimetres.
                      </p>
                    </div>

                    <button
                      type="button"
                      className="garment-secondary-button"
                      onClick={addMeasurementField}
                    >
                      <Plus size={16} />
                      Add field
                    </button>
                  </div>

                  <div className="garment-field-list">
                    {form.fields.map((field, index) => (
                      <div className="garment-field-editor" key={index}>
                        <div className="garment-field-number">
                          {index + 1}
                        </div>

                        <div className="garment-field-inputs">
                          <label className="garment-form-group">
                            <span>Measurement label *</span>
                            <input
                              type="text"
                              value={field.label}
                              onChange={(event) =>
                                updateMeasurementField(
                                  index,
                                  "label",
                                  event.target.value
                                )
                              }
                              placeholder="e.g. Chest"
                              required
                            />
                          </label>

                          <label className="garment-form-group">
                            <span>Field key</span>
                            <input
                              type="text"
                              value={field.key}
                              onChange={(event) =>
                                updateMeasurementField(
                                  index,
                                  "key",
                                  event.target.value
                                )
                              }
                              placeholder="e.g. chest"
                              required
                            />
                          </label>

                          <label className="garment-form-group garment-field-instructions">
                            <span>Instructions</span>
                            <input
                              type="text"
                              value={field.instructions}
                              onChange={(event) =>
                                updateMeasurementField(
                                  index,
                                  "instructions",
                                  event.target.value
                                )
                              }
                              placeholder="How should this measurement be taken?"
                            />
                          </label>

                          <label className="garment-required-toggle">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(event) =>
                                updateMeasurementField(
                                  index,
                                  "required",
                                  event.target.checked
                                )
                              }
                            />
                            Required measurement
                          </label>
                        </div>

                        <button
                          type="button"
                          className="garment-remove-field"
                          onClick={() => removeMeasurementField(index)}
                          disabled={form.fields.length === 1}
                          title="Remove measurement field"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="garment-form-section">
                  <div className="garment-section-heading">
                    <div>
                      <h3>Measurement reference images</h3>
                      <p>
                        Choose images directly from your Mac. JPG, PNG and
                        WebP files up to 5 MB are supported.
                      </p>
                    </div>

                    <button
                      type="button"
                      className="garment-secondary-button"
                      onClick={addReferenceImage}
                    >
                      <Plus size={16} />
                      Add image
                    </button>
                  </div>

                  {form.referenceImages.length === 0 ? (
                    <div className="garment-no-images">
                      <ImageIcon size={21} />
                      <span>No reference images added yet.</span>
                    </div>
                  ) : (
                    <div className="garment-image-editor-list">
                      {form.referenceImages.map((image, index) => (
                        <div className="garment-image-editor" key={index}>
                          <div className="garment-image-editor-heading">
                            <strong>Reference image {index + 1}</strong>
                            <button
                              type="button"
                              onClick={() => removeReferenceImage(index)}
                              disabled={uploadingImageIndex === index}
                              title="Remove reference image"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <div className="garment-form-grid">
                            <label className="garment-form-group">
                              <span>Image title *</span>
                              <input
                                type="text"
                                value={image.title}
                                onChange={(event) =>
                                  updateReferenceImage(
                                    index,
                                    "title",
                                    event.target.value
                                  )
                                }
                                placeholder="e.g. Blazer waist width"
                              />
                            </label>

                            <label className="garment-form-group">
                              <span>View</span>
                              <select
                                value={image.view}
                                onChange={(event) =>
                                  updateReferenceImage(
                                    index,
                                    "view",
                                    event.target.value
                                  )
                                }
                              >
                                {IMAGE_VIEWS.map((view) => (
                                  <option key={view} value={view}>
                                    {view}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <div className="garment-form-group garment-full-width">
                              <span>Upload image from your Mac</span>
                              <label className="garment-upload-control">
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  disabled={uploadingImageIndex !== null}
                                  onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    handleImageUpload(index, file);
                                    event.target.value = "";
                                  }}
                                />

                                <span className="garment-secondary-button">
                                  {uploadingImageIndex === index ? (
                                    <>
                                      <RefreshCw
                                        size={16}
                                        className="garment-loading-icon"
                                      />
                                      Uploading...
                                    </>
                                  ) : (
                                    <>
                                      <Upload size={16} />
                                      Choose Image
                                    </>
                                  )}
                                </span>
                              </label>
                              <small>
                                Maximum 5 MB. Supported formats: JPG, PNG,
                                WebP.
                              </small>
                            </div>

                            <label className="garment-form-group garment-full-width">
                              <span>Image URL (optional)</span>
                              <input
                                type="url"
                                value={
                                  image.url.startsWith("http")
                                    ? image.url
                                    : ""
                                }
                                onChange={(event) =>
                                  updateReferenceImage(
                                    index,
                                    "url",
                                    event.target.value
                                  )
                                }
                                placeholder="Or enter an existing external image URL"
                              />
                            </label>

                            <label className="garment-form-group garment-full-width">
                              <span>Image instructions</span>
                              <input
                                type="text"
                                value={image.instructions}
                                onChange={(event) =>
                                  updateReferenceImage(
                                    index,
                                    "instructions",
                                    event.target.value
                                  )
                                }
                                placeholder="Explain what this diagram shows..."
                              />
                            </label>

                            <label className="garment-form-group garment-full-width">
                              <span>Related measurement keys</span>
                              <input
                                type="text"
                                value={image.measurementKeys.join(", ")}
                                onChange={(event) =>
                                  updateReferenceImage(
                                    index,
                                    "measurementKeys",
                                    event.target.value
                                      .split(",")
                                      .map((key) => key.trim())
                                      .filter(Boolean)
                                  )
                                }
                                placeholder="chest, shoulder, sleeveLength"
                              />
                              <small>
                                Separate multiple field keys with commas.
                              </small>
                            </label>
                          </div>

                          {image.url && (
                            <div className="garment-image-preview">
                              <img
                                src={getImageSource(image.url)}
                                alt={image.title || "Measurement reference"}
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                }}
                              />
                            </div>
                          )}

                          {image.url && (
                            <small className="garment-upload-success">
                              <CheckCircle2 size={14} />
                              Image selected and ready to save with this
                              template.
                            </small>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="garment-modal-footer">
                <button
                  type="button"
                  className="garment-cancel-button"
                  onClick={resetForm}
                  disabled={saving || uploadingImageIndex !== null}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="garment-primary-button"
                  disabled={saving || uploadingImageIndex !== null}
                >
                  {saving || uploadingImageIndex !== null ? (
                    <RefreshCw
                      size={17}
                      className="garment-loading-icon"
                    />
                  ) : (
                    <Save size={17} />
                  )}
                  {uploadingImageIndex !== null
                    ? "Uploading image..."
                    : saving
                      ? "Saving..."
                      : editingId
                        ? "Save Changes"
                        : "Create Template"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.section>
  );
}

export default GarmentTemplates;
