
const express = require("express");
const mongoose = require("mongoose");

const Measurement = require("../models/Measurement");
const Customer = require("../models/Customer");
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
    const { customer, shirt, pant, notes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(customer)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customerExists = await Customer.findById(customer);

    if (!customerExists) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    if (!shirt && !pant) {
      return res.status(400).json({
        success: false,
        message: "Add shirt or pant measurements",
      });
    }

    const measurement = await Measurement.create({
      customer,
      shirt,
      pant,
      notes,
    });

    await logActivity({
      userId: req.user._id,
      action: "Measurement Created",
      entityType: "Measurement",
      entityId: measurement._id,
      description: `Created measurements for ${customerExists.name}`,
      details: {
        customerName: customerExists.name,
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

    if (req.body.shirt !== undefined) {
      measurement.shirt = req.body.shirt;
    }

    if (req.body.pant !== undefined) {
      measurement.pant = req.body.pant;
    }

    if (req.body.notes !== undefined) {
      measurement.notes = req.body.notes;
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
