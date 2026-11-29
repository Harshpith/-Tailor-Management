
const express = require("express");
const router = express.Router();

const Customer = require("../models/Customer");
const logActivity = require("../utils/logActivity");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Require login and allow Admin and Staff
router.use(protect, authorizeRoles("admin", "staff"));

// GET: Fetch all customers
router.get("/", async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// POST: Add a new customer
router.post("/", async (req, res) => {
  try {
    const { name, phone, email, address, notes } = req.body;

    const customer = await Customer.create({
      name,
      phone,
      email,
      address,
      notes,
    });

    await logActivity({
      userId: req.user._id,
      action: "Customer Created",
      entityType: "Customer",
      entityId: customer._id,
      description: `Created customer ${customer.name}`,
      details: {
        customerName: customer.name,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Customer added successfully",
      data: customer,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// GET: Fetch one customer by ID
router.get("/:id", async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    console.error("Get customer error:", error);

    return res.status(400).json({
      success: false,
      message: "Invalid customer ID",
    });
  }
});

// PUT: Update an existing customer
router.put("/:id", async (req, res) => {
  try {
    const { name, phone, email, address, notes } = req.body;

    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      { name, phone, email, address, notes },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    await logActivity({
      userId: req.user._id,
      action: "Customer Updated",
      entityType: "Customer",
      entityId: customer._id,
      description: `Updated customer ${customer.name}`,
      details: {
        customerName: customer.name,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      data: customer,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// DELETE: Delete a customer (Admin only)
router.delete("/:id", authorizeRoles("admin"), async (req, res) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    await logActivity({
      userId: req.user._id,
      action: "Customer Deleted",
      entityType: "Customer",
      entityId: customer._id,
      description: `Deleted customer ${customer.name}`,
      details: {
        customerName: customer.name,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Customer deleted successfully",
    });
  } catch (error) {
    console.error("Delete customer error:", error);

    return res.status(400).json({
      success: false,
      message: "Invalid customer ID",
    });
  }
});

module.exports = router;
