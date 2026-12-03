
const mongoose = require("mongoose");

// Each garment template can have its own measurement fields.
const garmentFieldSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, "Measurement field key is required"],
      trim: true,
      lowercase: true,
      match: [
        /^[a-z][a-zA-Z0-9]*$/,
        "Use letters and numbers for measurement keys",
      ],
    },

    label: {
      type: String,
      required: [true, "Measurement field label is required"],
      trim: true,
    },

    instructions: {
      type: String,
      trim: true,
      default: "",
    },

    required: {
      type: Boolean,
      default: true,
    },

    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

// Reusable reference diagrams for measuring garments.
const referenceImageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      default: "",
    },

    url: {
      type: String,
      trim: true,
      default: "",
    },

    view: {
      type: String,
      enum: ["Front", "Back", "Side", "Detail"],
      default: "Front",
    },

    instructions: {
      type: String,
      trim: true,
      default: "",
    },

    measurementKeys: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

// Main garment template schema.
const garmentTemplateSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: [true, "Garment category is required"],
      trim: true,
    },

    garmentName: {
      type: String,
      required: [true, "Garment name is required"],
      trim: true,
    },

    targetGroup: {
      type: String,
      enum: ["Men", "Women", "Children", "Unisex"],
      required: [true, "Customer group is required"],
    },

    fitType: {
      type: String,
      trim: true,
      default: "Regular",
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    fields: {
      type: [garmentFieldSchema],
      default: [],
    },

    referenceImages: {
      type: [referenceImageSchema],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate measurement keys within the same template.
garmentTemplateSchema.pre("validate", function () {
  const keys = this.fields.map((field) => field.key);
  const uniqueKeys = new Set(keys);

  if (keys.length !== uniqueKeys.size) {
    this.invalidate(
      "fields",
      "Measurement field keys must be unique within a template"
    );
  }
});

// Useful indexes for filtering templates.
garmentTemplateSchema.index({
  category: 1,
  targetGroup: 1,
  isActive: 1,
});

garmentTemplateSchema.index({
  garmentName: 1,
  targetGroup: 1,
});

const GarmentTemplate = mongoose.model(
  "GarmentTemplate",
  garmentTemplateSchema
);

module.exports = GarmentTemplate;
