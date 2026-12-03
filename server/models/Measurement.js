
const mongoose = require("mongoose");

// Reusable measurement value.
// Every measurement stores inches and centimeters.
const measurementValueSchema = new mongoose.Schema(
  {
    inches: {
      type: Number,
      min: [0, "Measurement cannot be negative"],
    },
    cm: {
      type: Number,
      min: [0, "Measurement cannot be negative"],
    },
  },
  { _id: false }
);

// Shirt measurement fields — existing system
const shirtSchema = new mongoose.Schema(
  {
    neck: measurementValueSchema,
    shoulder: measurementValueSchema,
    chest: measurementValueSchema,
    waist: measurementValueSchema,
    sleeveLength: measurementValueSchema,
    shirtLength: measurementValueSchema,
    bicep: measurementValueSchema,
    cuff: measurementValueSchema,
  },
  { _id: false }
);

// Pant measurement fields — existing system
const pantSchema = new mongoose.Schema(
  {
    waist: measurementValueSchema,
    hip: measurementValueSchema,
    thigh: measurementValueSchema,
    knee: measurementValueSchema,
    bottom: measurementValueSchema,
    inseam: measurementValueSchema,
    outseam: measurementValueSchema,
    rise: measurementValueSchema,
  },
  { _id: false }
);

// Snapshot of a garment template's measurement field definitions.
// This preserves the original labels and instructions for old records.
const templateFieldSnapshotSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    instructions: {
      type: String,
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

// Snapshot of the selected garment template.
const templateSnapshotSchema = new mongoose.Schema(
  {
    garmentName: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      default: "",
    },
    targetGroup: {
      type: String,
      default: "",
    },
    fitType: {
      type: String,
      default: "Regular",
    },
    fields: {
      type: [templateFieldSnapshotSchema],
      default: [],
    },
  },
  { _id: false }
);

// Actual customer measurements for dynamic garment templates.
const customMeasurementSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    inches: {
      type: Number,
      min: [0, "Measurement cannot be negative"],
    },
    cm: {
      type: Number,
      min: [0, "Measurement cannot be negative"],
    },
  },
  { _id: false }
);

// Main measurement schema
const measurementSchema = new mongoose.Schema(
  {
    // Link measurements to an existing customer
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: [true, "Customer ID is required"],
      index: true,
    },

    // Existing fixed Shirt measurements
    shirt: {
      type: shirtSchema,
      default: undefined,
    },

    // Existing fixed Pant measurements
    pant: {
      type: pantSchema,
      default: undefined,
    },

    // New dynamic garment template reference
    template: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GarmentTemplate",
      default: null,
    },

    // Preserve template details when a measurement is recorded
    templateSnapshot: {
      type: templateSnapshotSchema,
      default: undefined,
    },

    // Actual measurements based on the selected template
    customMeasurements: {
      type: [customMeasurementSchema],
      default: undefined,
    },

    // Measurement version history
    version: {
      type: Number,
      default: 1,
      min: 1,
    },

    // Admin verification
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },

    reviewedBy: {
      type: String,
      trim: true,
      default: "",
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Automatically calculate the missing measurement unit.
const roundToTwo = (value) =>
  Math.round(value * 100) / 100;

const shirtFields = [
  "neck",
  "shoulder",
  "chest",
  "waist",
  "sleeveLength",
  "shirtLength",
  "bicep",
  "cuff",
];

const pantFields = [
  "waist",
  "hip",
  "thigh",
  "knee",
  "bottom",
  "inseam",
  "outseam",
  "rise",
];

measurementSchema.pre("validate", function () {
  // Existing Shirt and Pant measurements
  const groups = [
    { data: this.shirt, fields: shirtFields },
    { data: this.pant, fields: pantFields },
  ];

  for (const group of groups) {
    if (!group.data) continue;

    for (const field of group.fields) {
      const value = group.data[field];

      if (!value) continue;

      if (value.inches != null && value.cm == null) {
        value.cm = roundToTwo(value.inches * 2.54);
      }

      if (value.cm != null && value.inches == null) {
        value.inches = roundToTwo(value.cm / 2.54);
      }
    }
  }

  // New dynamic garment measurements
  if (this.customMeasurements) {
    for (const measurement of this.customMeasurements) {
      if (
        measurement.inches != null &&
        measurement.cm == null
      ) {
        measurement.cm = roundToTwo(
          measurement.inches * 2.54
        );
      }

      if (
        measurement.cm != null &&
        measurement.inches == null
      ) {
        measurement.inches = roundToTwo(
          measurement.cm / 2.54
        );
      }
    }
  }
});

// Helpful index for customer measurement history
measurementSchema.index({
  customer: 1,
  createdAt: -1,
});

const Measurement = mongoose.model(
  "Measurement",
  measurementSchema
);

module.exports = Measurement;
