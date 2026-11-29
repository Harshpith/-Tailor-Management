
const express = require("express");

const ActivityLog = require("../models/ActivityLog");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Only Admin can access activity logs.
router.use(protect, authorizeRoles("admin"));

// GET all activity logs
router.get("/", async (req, res) => {
  try {
    const logs = await ActivityLog.find()
      .populate("performedBy", "name email role")
      .sort({ createdAt: -1 })
      .limit(200);

    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch activity logs.",
      error: error.message,
    });
  }
});

module.exports = router;
