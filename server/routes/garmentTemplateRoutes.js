
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const GarmentTemplate = require("../models/GarmentTemplate");
const logActivity = require("../utils/logActivity");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// --------------------------------------------------
// IMAGE UPLOAD CONFIGURATION
// --------------------------------------------------

// Directory where garment reference images are stored.
const uploadDirectory = path.join(
  __dirname,
  "../uploads/garment-references"
);

// Create the upload directory automatically if needed.
fs.mkdirSync(uploadDirectory, { recursive: true });

// Configure image storage.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extensions = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
    };

    const extension = extensions[file.mimetype];

    cb(null, `${crypto.randomUUID()}${extension}`);
  },
});

// Configure Multer.
const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new Error("Only JPG, PNG and WebP images are allowed.")
      );
    }

    cb(null, true);
  },
});

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

// All routes require an authenticated Admin or Staff.
router.use(protect, authorizeRoles("admin", "staff"));

// --------------------------------------------------
// UPLOAD GARMENT REFERENCE IMAGE
// --------------------------------------------------

// POST: Upload a garment reference image.
// Admin only.
router.post(
  "/upload",
  authorizeRoles("admin"),
  (req, res, next) => {
    upload.single("image")(req, res, (error) => {
      if (error) {
        let message = error.message;

        if (error instanceof multer.MulterError) {
          if (error.code === "LIMIT_FILE_SIZE") {
            message = "Image size must not exceed 5 MB.";
          } else if (error.code === "LIMIT_FILE_COUNT") {
            message = "Please upload only one image at a time.";
          }
        }

        return res.status(400).json({
          success: false,
          message,
        });
      }

      next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image to upload.",
        });
      }

      const imagePath =
        `/uploads/garment-references/${req.file.filename}`;

      return res.status(201).json({
        success: true,
        message: "Reference image uploaded successfully.",
        data: {
          filename: req.file.filename,
          url: imagePath,
          size: req.file.size,
          mimetype: req.file.mimetype,
        },
      });
    } catch (error) {
      // Remove the uploaded file if processing fails.
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error("Upload garment reference image error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to upload reference image.",
      });
    }
  }
);

// --------------------------------------------------
// GET ALL GARMENT TEMPLATES
// --------------------------------------------------

// GET: View garment templates.
// Staff and Admin can view active templates.
// Admin can also view inactive templates.
router.get("/", async (req, res) => {
  try {
    const filter = {};

    if (req.user.role !== "admin") {
      filter.isActive = true;
    }

    const templates = await GarmentTemplate.find(filter)
      .populate("createdBy", "name email")
      .sort({ category: 1, garmentName: 1 });

    return res.status(200).json({
      success: true,
      count: templates.length,
      data: templates,
    });
  } catch (error) {
    console.error("Fetch garment templates error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch garment templates.",
    });
  }
});

// --------------------------------------------------
// GET ONE GARMENT TEMPLATE
// --------------------------------------------------

// GET: View one garment template.
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid garment template ID.",
      });
    }

    const template = await GarmentTemplate.findById(req.params.id)
      .populate("createdBy", "name email");

    if (!template) {
      return res.status(404).json({
        success: false,
        message: "Garment template not found.",
      });
    }

    if (!template.isActive && req.user.role !== "admin") {
      return res.status(404).json({
        success: false,
        message: "Garment template not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: template,
    });
  } catch (error) {
    console.error("Fetch garment template error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch garment template.",
    });
  }
});

// --------------------------------------------------
// CREATE GARMENT TEMPLATE
// --------------------------------------------------

// POST: Create a garment template.
// Admin only.
router.post(
  "/",
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const {
        category,
        garmentName,
        targetGroup,
        fitType,
        description,
        fields,
        referenceImages,
      } = req.body;

      if (
        !category?.trim() ||
        !garmentName?.trim() ||
        !targetGroup
      ) {
        return res.status(400).json({
          success: false,
          message: "Category, garment name and customer group are required.",
        });
      }

      if (
        !["Men", "Women", "Children", "Unisex"].includes(targetGroup)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid customer group.",
        });
      }

      if (fields !== undefined && !Array.isArray(fields)) {
        return res.status(400).json({
          success: false,
          message: "Measurement fields must be an array.",
        });
      }

      if (
        referenceImages !== undefined &&
        !Array.isArray(referenceImages)
      ) {
        return res.status(400).json({
          success: false,
          message: "Reference images must be an array.",
        });
      }

      const template = await GarmentTemplate.create({
        category: category.trim(),
        garmentName: garmentName.trim(),
        targetGroup,
        fitType: fitType || "Regular",
        description: description || "",
        fields: fields || [],
        referenceImages: referenceImages || [],
        createdBy: req.user._id,
      });

      await logActivity({
        userId: req.user._id,
        action: "Garment Template Created",
        entityType: "GarmentTemplate",
        entityId: template._id,
        description: `Created ${template.garmentName} garment template`,
        details: {
          category: template.category,
          garmentName: template.garmentName,
          targetGroup: template.targetGroup,
        },
      });

      return res.status(201).json({
        success: true,
        message: "Garment template created successfully.",
        data: template,
      });
    } catch (error) {
      console.error("Create garment template error:", error.message);

      if (error.name === "ValidationError") {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to create garment template.",
      });
    }
  }
);

// --------------------------------------------------
// UPDATE GARMENT TEMPLATE
// --------------------------------------------------

// PUT: Update a garment template.
// Admin only.
router.put(
  "/:id",
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid garment template ID.",
        });
      }

      const template = await GarmentTemplate.findById(req.params.id);

      if (!template) {
        return res.status(404).json({
          success: false,
          message: "Garment template not found.",
        });
      }

      const allowedFields = [
        "category",
        "garmentName",
        "targetGroup",
        "fitType",
        "description",
        "fields",
        "referenceImages",
      ];

      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          template[field] = req.body[field];
        }
      }

      await template.save();

      await logActivity({
        userId: req.user._id,
        action: "Garment Template Updated",
        entityType: "GarmentTemplate",
        entityId: template._id,
        description: `Updated ${template.garmentName} garment template`,
        details: {
          category: template.category,
          garmentName: template.garmentName,
          targetGroup: template.targetGroup,
        },
      });

      return res.status(200).json({
        success: true,
        message: "Garment template updated successfully.",
        data: template,
      });
    } catch (error) {
      console.error("Update garment template error:", error.message);

      if (error.name === "ValidationError") {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to update garment template.",
      });
    }
  }
);

// --------------------------------------------------
// ACTIVATE OR DEACTIVATE GARMENT TEMPLATE
// --------------------------------------------------

// PATCH: Activate or deactivate a garment template.
// Admin only.
router.patch(
  "/:id/status",
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid garment template ID.",
        });
      }

      const { isActive } = req.body;

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid template status.",
        });
      }

      const template = await GarmentTemplate.findById(req.params.id);

      if (!template) {
        return res.status(404).json({
          success: false,
          message: "Garment template not found.",
        });
      }

      const previousStatus = template.isActive;

      template.isActive = isActive;
      await template.save();

      if (previousStatus !== isActive) {
        await logActivity({
          userId: req.user._id,
          action: isActive
            ? "Garment Template Activated"
            : "Garment Template Deactivated",
          entityType: "GarmentTemplate",
          entityId: template._id,
          description: `${isActive ? "Activated" : "Deactivated"} ${template.garmentName} garment template`,
          details: {
            garmentName: template.garmentName,
            category: template.category,
            isActive,
          },
        });
      }

      return res.status(200).json({
        success: true,
        message: `Garment template ${isActive ? "activated" : "deactivated"} successfully.`,
        data: template,
      });
    } catch (error) {
      console.error("Update garment template status error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to update garment template status.",
      });
    }
  }
);

module.exports = router;
