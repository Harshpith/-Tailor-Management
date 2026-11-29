
const express = require("express");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Customer = require("../models/Customer");
const logActivity = require("../utils/logActivity");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Require login — Admin and Staff can manage orders
router.use(protect, authorizeRoles("admin", "staff"));

// CREATE a new order
router.post("/", async (req, res) => {
  try {
    const {
      customer,
      garment,
      orderDate,
      deliveryDate,
      quantity,
      price,
      status,
      notes,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(customer)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    const existingCustomer = await Customer.findById(customer);

    if (!existingCustomer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    if (
      !orderDate ||
      !deliveryDate ||
      new Date(deliveryDate) < new Date(orderDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid order and delivery dates.",
      });
    }

    const order = await Order.create({
      orderNumber: `ORD-${Date.now()}`,
      customer,
      garment,
      orderDate,
      deliveryDate,
      quantity,
      price,
      status,
      notes,
    });

    const populatedOrder = await Order.findById(order._id)
      .populate("customer", "name phone");

    await logActivity({
      userId: req.user._id,
      action: "Order Created",
      entityType: "Order",
      entityId: order._id,
      description: `Created order ${order.orderNumber} for ${existingCustomer.name}`,
      details: {
        orderNumber: order.orderNumber,
        customerName: existingCustomer.name,
        garment: order.garment,
        quantity: order.quantity,
        price: order.price,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully.",
      data: populatedOrder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET all orders
router.get("/", async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("customer", "name phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// UPDATE an order
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    ).populate("customer", "name phone");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    await logActivity({
      userId: req.user._id,
      action: "Order Updated",
      entityType: "Order",
      entityId: order._id,
      description: `Updated order ${order.orderNumber}`,
      details: {
        orderNumber: order.orderNumber,
        customerName: order.customer?.name || "Unknown",
        status: order.status,
        quantity: order.quantity,
        price: order.price,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Order updated successfully.",
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// DELETE an order — Admin only
router.delete("/:id", authorizeRoles("admin"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findById(req.params.id)
      .populate("customer", "name");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const orderDetails = {
      orderNumber: order.orderNumber,
      customerName: order.customer?.name || "Unknown",
    };

    await order.deleteOne();

    await logActivity({
      userId: req.user._id,
      action: "Order Deleted",
      entityType: "Order",
      entityId: order._id,
      description: `Deleted order ${orderDetails.orderNumber}`,
      details: orderDetails,
    });

    return res.status(200).json({
      success: true,
      message: "Order deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
