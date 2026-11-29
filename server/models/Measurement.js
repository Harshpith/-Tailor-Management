
const mongoose = require("mongoose");

// Reusable measurement field.
// Every measurement can store inches and centimeters.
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

// Shirt measurement fields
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

// Pant measurement fields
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

    // Shirt measurements
    shirt: {
      type: shirtSchema,
      default: undefined,
    },

    // Pant measurements
    pant: {
      type: pantSchema,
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

// Automatically calculate the missing unit.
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
  const groups = [
    { data: this.shirt, fields: shirtFields },
    { data: this.pant, fields: pantFields },
  ];

  for (const group of groups) {
    if (!group.data) continue;

    for (const field of group.fields) {
      const value = group.data[field];

      if (!value) continue;

      // Convert inches to centimeters
      if (value.inches != null && value.cm == null) {
        value.cm = roundToTwo(value.inches * 2.54);
      }

      // Convert centimeters to inches
      if (value.cm != null && value.inches == null) {
        value.inches = roundToTwo(value.cm / 2.54);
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
