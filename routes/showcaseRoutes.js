const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const CustomerShowcase = require("../models/CustomerShowcase");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME?.trim(),
  api_key: process.env.API_KEY?.trim(),
  api_secret: process.env.API_SECRET?.trim(),
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];
    if (allowed.includes(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new Error("Only JPG, PNG, WEBP, and AVIF images are allowed."));
  },
});

function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "bella-seven-showcase",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

function cleanString(v) {
  return typeof v === "string" ? v.trim() : "";
}

// PUBLIC: Active customer showcase photos
router.get("/", async (_req, res) => {
  try {
    const items = await CustomerShowcase.find({ active: true })
      .sort({ order: 1, createdAt: -1 })
      .populate("productId", "_id name price discountPrice images")
      .lean();

    return res.json({
      success: true,
      items,
    });
  } catch (err) {
    console.error("GET SHOWCASE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load customer showcase.",
    });
  }
});

// ADMIN: List all showcase photos
router.get("/admin/all", adminAuth, async (_req, res) => {
  try {
    const items = await CustomerShowcase.find()
      .sort({ order: 1, createdAt: -1 })
      .populate("productId", "_id name images")
      .lean();

    return res.json({
      success: true,
      items,
    });
  } catch (err) {
    console.error("ADMIN GET SHOWCASE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load showcase items.",
    });
  }
});

// ADMIN: Upload showcase photo
router.post("/upload", adminAuth, (req, res) => {
  upload.single("image")(req, res, async (multerErr) => {
    if (multerErr) {
      return res.status(400).json({
        success: false,
        message: multerErr.message || "Invalid image upload.",
      });
    }

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image file.",
        });
      }

      const url = await uploadToCloudinary(req.file.buffer);
      return res.json({
        success: true,
        url,
      });
    } catch (err) {
      console.error("SHOWCASE UPLOAD ERROR:", err);
      return res.status(500).json({
        success: false,
        message: "Failed to upload showcase image.",
      });
    }
  });
});

// ADMIN: Create showcase card
router.post("/", adminAuth, async (req, res) => {
  try {
    const image = cleanString(req.body.image);
    const title = cleanString(req.body.title);
    const rawProductId = cleanString(req.body.productId);
    const productId =
      rawProductId && mongoose.isValidObjectId(rawProductId)
        ? rawProductId
        : null;
    const active = req.body.active !== false;
    const order = Number.isFinite(Number(req.body.order))
      ? Number(req.body.order)
      : 0;

    if (!image) {
      return res.status(400).json({
        success: false,
        message: "Customer photo image is required.",
      });
    }

    const item = await CustomerShowcase.create({
      image,
      title,
      productId,
      active,
      order,
    });

    return res.status(201).json({
      success: true,
      message: "Customer showcase photo added!",
      item,
    });
  } catch (err) {
    console.error("CREATE SHOWCASE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to add showcase item.",
    });
  }
});

// ADMIN: Update showcase card
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid showcase ID.",
      });
    }

    const item = await CustomerShowcase.findById(id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Showcase item not found.",
      });
    }

    if (req.body.image !== undefined) {
      const nextImg = cleanString(req.body.image);
      if (!nextImg) {
        return res.status(400).json({
          success: false,
          message: "Image URL cannot be empty.",
        });
      }
      item.image = nextImg;
    }

    if (req.body.title !== undefined) {
      item.title = cleanString(req.body.title);
    }

    if (req.body.productId !== undefined) {
      const rawPid = cleanString(req.body.productId);
      item.productId =
        rawPid && mongoose.isValidObjectId(rawPid) ? rawPid : null;
    }

    if (typeof req.body.active === "boolean") {
      item.active = req.body.active;
    }

    if (req.body.order !== undefined && Number.isFinite(Number(req.body.order))) {
      item.order = Number(req.body.order);
    }

    await item.save();

    return res.json({
      success: true,
      message: "Showcase item updated!",
      item,
    });
  } catch (err) {
    console.error("UPDATE SHOWCASE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update showcase item.",
    });
  }
});

// ADMIN: Delete showcase card
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid showcase ID.",
      });
    }

    const deleted = await CustomerShowcase.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Showcase item not found.",
      });
    }

    return res.json({
      success: true,
      message: "Showcase item deleted!",
    });
  } catch (err) {
    console.error("DELETE SHOWCASE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to delete showcase item.",
    });
  }
});

module.exports = router;

