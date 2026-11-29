
const express = require("express");

const User = require("../models/User");
const logActivity = require("../utils/logActivity");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All routes below require an authenticated Admin.
router.use(protect, authorizeRoles("admin"));

// GET: View all users
router.get("/", async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error("Fetch users error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch users.",
    });
  }
});

// POST: Create a Staff account
router.post("/", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email and password.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const staff = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "staff",
      isActive: true,
    });

    await logActivity({
      userId: req.user._id,
      action: "Staff Created",
      entityType: "Staff",
      entityId: staff._id,
      description: `Created Staff account for ${staff.name}`,
      details: {
        staffName: staff.name,
        staffEmail: staff.email,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Staff account created successfully.",
      data: {
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        isActive: staff.isActive,
      },
    });
  } catch (error) {
    console.error("Create staff error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create Staff account.",
    });
  }
});

// PATCH: Activate or deactivate a user
router.patch("/:id/status", async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid account status.",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin accounts cannot be deactivated here.",
      });
    }

    const previousStatus = user.isActive;

    user.isActive = isActive;
    await user.save();

    // Record only an actual status change.
    if (previousStatus !== isActive) {
      const action = isActive
        ? "Staff Activated"
        : "Staff Deactivated";

      await logActivity({
        userId: req.user._id,
        action,
        entityType: "Staff",
        entityId: user._id,
        description: `${isActive ? "Activated" : "Deactivated"} Staff account for ${user.name}`,
        details: {
          staffName: user.name,
          staffEmail: user.email,
          isActive,
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: `User account ${isActive ? "activated" : "deactivated"} successfully.`,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Update user status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update user status.",
    });
  }
});

module.exports = router;
