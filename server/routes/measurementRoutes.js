
const express = require("express");
const mongoose = require("mongoose");

const Measurement = require("../models/Measurement");
const Customer = require("../models/Customer");
const GarmentTemplate = require("../models/GarmentTemplate");
const logActivity = require("../utils/logActivity");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Require login for all measurement routes
router.use(protect, authorizeRoles("admin", "staff"));


// Create a measurement
router.post("/", async (req, res) => {
  try {
    const {
      customer,
      shirt,
      pant,
      template,
      customMeasurements,
      notes,
    } = req.body;

    // Validate customer ID
    if (!mongoose.Types.ObjectId.isValid(customer)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    // Verify customer exists
    const customerExists = await Customer.findById(customer);

    if (!customerExists) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    let measurementData = {
      customer,
      notes,
    };

    // NEW: Dynamic garment template measurements
    if (template !== undefined && template !== null) {
      if (!mongoose.Types.ObjectId.isValid(template)) {
        return res.status(400).json({
          success: false,
          message: "Invalid garment template ID",
        });
      }

      // Do not mix fixed and dynamic measurement formats
      if (shirt || pant) {
        return res.status(400).json({
          success: false,
          message:
            "Use either a garment template or Shirt/Pant measurements, not both",
        });
      }

      if (
        !Array.isArray(customMeasurements) ||
        customMeasurements.length === 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide garment measurements",
        });
      }

      // Find an active garment template
      const garmentTemplate = await GarmentTemplate.findOne({
        _id: template,
        isActive: true,
      });

      if (!garmentTemplate) {
        return res.status(404).json({
          success: false,
          message: "Active garment template not found",
        });
      }

      // Create a map of allowed template fields
      const templateFields = new Map(
        garmentTemplate.fields.map((field) => [
          field.key,
          field,
        ])
      );

      const submittedKeys = new Set();

      const validatedMeasurements = [];

      // Validate each submitted measurement
      for (const item of customMeasurements) {
        if (!item || typeof item.key !== "string") {
          return res.status(400).json({
            success: false,
            message: "Every measurement must have a valid key",
          });
        }

        const key = item.key.trim().toLowerCase();

        // Reject duplicate keys
        if (submittedKeys.has(key)) {
          return res.status(400).json({
            success: false,
            message: `Duplicate measurement field: ${key}`,
          });
        }

        submittedKeys.add(key);

        // Only allow fields defined in the template
        const field = templateFields.get(key);

        if (!field) {
          return res.status(400).json({
            success: false,
            message: `Unknown measurement field: ${key}`,
          });
        }

        const hasInches =
          item.inches !== undefined &&
          item.inches !== null &&
          item.inches !== "";

        const hasCm =
          item.cm !== undefined &&
          item.cm !== null &&
          item.cm !== "";

        if (!hasInches && !hasCm) {
          return res.status(400).json({
            success: false,
            message: `Enter a measurement for ${field.label}`,
          });
        }

        const inches = hasInches ? Number(item.inches) : null;
        const cm = hasCm ? Number(item.cm) : null;

        if (
          (hasInches &&
            (!Number.isFinite(inches) || inches <= 0)) ||
          (hasCm && (!Number.isFinite(cm) || cm <= 0))
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid measurement value for ${field.label}`,
          });
        }

        validatedMeasurements.push({
          key: field.key,
          label: field.label,
          ...(hasInches ? { inches } : {}),
          ...(hasCm ? { cm } : {}),
        });
      }

      // Check that every required template field was submitted
      const missingFields = garmentTemplate.fields
        .filter(
          (field) =>
            field.required &&
            !submittedKeys.has(field.key)
        )
        .map((field) => field.label);

      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Some required measurements are missing",
          missingFields,
        });
      }

      // Save the template reference and its original snapshot
      measurementData.template = garmentTemplate._id;

      measurementData.templateSnapshot = {
        garmentName: garmentTemplate.garmentName,
        category: garmentTemplate.category,
        targetGroup: garmentTemplate.targetGroup,
        fitType: garmentTemplate.fitType,
        fields: garmentTemplate.fields.map((field) => ({
          key: field.key,
          label: field.label,
          instructions: field.instructions,
          required: field.required,
          sortOrder: field.sortOrder,
        })),
      };

      measurementData.customMeasurements =
        validatedMeasurements;
    } else {
      // EXISTING: Fixed Shirt and Pant measurements
      if (!shirt && !pant) {
        return res.status(400).json({
          success: false,
          message:
            "Add shirt, pant, or garment template measurements",
        });
      }

      measurementData.shirt = shirt;
      measurementData.pant = pant;
    }

    // Save measurement
    const measurement = await Measurement.create(
      measurementData
    );

    // Activity logging
    await logActivity({
      userId: req.user._id,
      action: "Measurement Created",
      entityType: "Measurement",
      entityId: measurement._id,
      description: `Created measurements for ${customerExists.name}`,
      details: {
        customerName: customerExists.name,
        garmentName:
          measurement.templateSnapshot?.garmentName ||
          (shirt && pant
            ? "Shirt and Pant"
            : shirt
              ? "Shirt"
              : "Pant"),
      },
    });

    return res.status(201).json({
      success: true,
      message: "Measurement saved successfully",
      data: measurement,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});


// Get all measurements
router.get("/", async (req, res) => {
  try {
    const measurements = await Measurement.find()
      .populate("customer", "name phone")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: measurements.length,
      data: measurements,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get measurement history for one customer
router.get("/customer/:customerId", async (req, res) => {
  try {
    const { customerId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const measurements = await Measurement.find({
      customer: customerId,
    }).sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: measurements.length,
      data: measurements,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Approve or reject a measurement — Admin only
router.put("/:id/review", authorizeRoles("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid measurement ID",
      });
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Approved or Rejected",
      });
    }

    if (status === "Rejected" && !rejectionReason?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a rejection reason",
      });
    }

    const measurement = await Measurement.findById(id)
      .populate("customer", "name");

    if (!measurement) {
      return res.status(404).json({
        success: false,
        message: "Measurement not found",
      });
    }

    if (measurement.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending measurements can be reviewed",
      });
    }

    measurement.status = status;
    measurement.reviewedBy = req.user.name;
    measurement.reviewedAt = new Date();
    measurement.rejectionReason =
      status === "Rejected" ? rejectionReason.trim() : "";

    await measurement.save();

    await logActivity({
      userId: req.user._id,
      action: `Measurement ${status}`,
      entityType: "Measurement",
      entityId: measurement._id,
      description: `${status} measurements for ${measurement.customer?.name || "a customer"}`,
      details: {
        customerName: measurement.customer?.name || "Unknown",
        status,
        rejectionReason:
          status === "Rejected" ? rejectionReason.trim() : "",
      },
    });

    return res.json({
      success: true,
      message: `Measurement ${status.toLowerCase()} successfully`,
      data: measurement,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});


// Update a measurement — Admin and Staff
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid measurement ID",
      });
    }

    const measurement = await Measurement.findById(id)
      .populate("customer", "name");

    if (!measurement) {
      return res.status(404).json({
        success: false,
        message: "Measurement not found",
      });
    }

    if (measurement.status === "Approved") {
      return res.status(403).json({
        success: false,
        message: "Approved measurements cannot be edited",
      });
    }

    // Update existing Shirt measurements
    if (req.body.shirt !== undefined) {
      measurement.shirt = req.body.shirt;
    }

    // Update existing Pant measurements
    if (req.body.pant !== undefined) {
      measurement.pant = req.body.pant;
    }

    // Update notes
    if (req.body.notes !== undefined) {
      measurement.notes = req.body.notes;
    }

    // Update dynamic garment measurements
    if (
      req.body.template !== undefined ||
      req.body.customMeasurements !== undefined
    ) {
      const templateId =
        req.body.template !== undefined
          ? req.body.template
          : measurement.template?.toString();

      const customMeasurements =
        req.body.customMeasurements;

      if (!templateId || !mongoose.Types.ObjectId.isValid(templateId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid garment template ID",
        });
      }

      if (
        req.body.shirt !== undefined ||
        req.body.pant !== undefined
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Use either a garment template or Shirt/Pant measurements, not both",
        });
      }

      if (
        !Array.isArray(customMeasurements) ||
        customMeasurements.length === 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide garment measurements",
        });
      }

      const garmentTemplate = await GarmentTemplate.findOne({
        _id: templateId,
        isActive: true,
      });

      if (!garmentTemplate) {
        return res.status(404).json({
          success: false,
          message: "Active garment template not found",
        });
      }

      const templateFields = new Map(
        garmentTemplate.fields.map((field) => [
          field.key,
          field,
        ])
      );

      const submittedKeys = new Set();
      const validatedMeasurements = [];

      for (const item of customMeasurements) {
        if (!item || typeof item.key !== "string") {
          return res.status(400).json({
            success: false,
            message: "Every measurement must have a valid key",
          });
        }

        const key = item.key.trim().toLowerCase();

        if (submittedKeys.has(key)) {
          return res.status(400).json({
            success: false,
            message: `Duplicate measurement field: ${key}`,
          });
        }

        submittedKeys.add(key);

        const field = templateFields.get(key);

        if (!field) {
          return res.status(400).json({
            success: false,
            message: `Unknown measurement field: ${key}`,
          });
        }

        const hasInches =
          item.inches !== undefined &&
          item.inches !== null &&
          item.inches !== "";

        const hasCm =
          item.cm !== undefined &&
          item.cm !== null &&
          item.cm !== "";

        if (!hasInches && !hasCm) {
          return res.status(400).json({
            success: false,
            message: `Enter a measurement for ${field.label}`,
          });
        }

        const inches = hasInches ? Number(item.inches) : null;
        const cm = hasCm ? Number(item.cm) : null;

        if (
          (hasInches &&
            (!Number.isFinite(inches) || inches <= 0)) ||
          (hasCm &&
            (!Number.isFinite(cm) || cm <= 0))
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid measurement value for ${field.label}`,
          });
        }

        validatedMeasurements.push({
          key: field.key,
          label: field.label,
          ...(hasInches ? { inches } : {}),
          ...(hasCm ? { cm } : {}),
        });
      }

      const missingFields = garmentTemplate.fields
        .filter(
          (field) =>
            field.required &&
            !submittedKeys.has(field.key)
        )
        .map((field) => field.label);

      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Some required measurements are missing",
          missingFields,
        });
      }

      measurement.template = garmentTemplate._id;

      measurement.templateSnapshot = {
        garmentName: garmentTemplate.garmentName,
        category: garmentTemplate.category,
        targetGroup: garmentTemplate.targetGroup,
        fitType: garmentTemplate.fitType,
        fields: garmentTemplate.fields.map((field) => ({
          key: field.key,
          label: field.label,
          instructions: field.instructions,
          required: field.required,
          sortOrder: field.sortOrder,
        })),
      };

      measurement.customMeasurements = validatedMeasurements;

      // A dynamic template measurement replaces old fixed fields.
      measurement.shirt = undefined;
      measurement.pant = undefined;
    }

    measurement.status = "Pending";
    measurement.reviewedBy = "";
    measurement.reviewedAt = null;
    measurement.rejectionReason = "";

    await measurement.save();

    await logActivity({
      userId: req.user._id,
      action: "Measurement Updated",
      entityType: "Measurement",
      entityId: measurement._id,
      description: `Updated measurements for ${measurement.customer?.name || "a customer"}`,
      details: {
        customerName: measurement.customer?.name || "Unknown",
        garmentName:
          measurement.templateSnapshot?.garmentName ||
          "Shirt/Pant",
      },
    });

    return res.json({
      success: true,
      message: "Measurement updated successfully",
      data: measurement,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});


// Delete a measurement — Admin only
router.delete("/:id", authorizeRoles("admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid measurement ID",
      });
    }

    const measurement = await Measurement.findById(id)
      .populate("customer", "name");

    if (!measurement) {
      return res.status(404).json({
        success: false,
        message: "Measurement not found",
      });
    }

    const customerName = measurement.customer?.name || "a customer";

    await measurement.deleteOne();

    await logActivity({
      userId: req.user._id,
      action: "Measurement Deleted",
      entityType: "Measurement",
      entityId: measurement._id,
      description: `Deleted measurements for ${customerName}`,
      details: {
        customerName,
      },
    });

    return res.json({
      success: true,
      message: "Measurement deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
