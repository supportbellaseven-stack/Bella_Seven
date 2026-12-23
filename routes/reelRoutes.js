const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const Reel = require("../models/Reel");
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
    fileSize: 50 * 1024 * 1024, // 50 MB for videos/images
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
      "video/mp4",
      "video/webm",
      "video/quicktime",
    ];
    if (allowed.includes(file.mimetype)) {
      return cb(null, true);
    }
    return cb(
      new Error("Only JPG, PNG, WEBP, AVIF images or MP4/MOV/WEBM videos are allowed.")
    );
  },
});

function uploadMediaToCloudinary(buffer, mimetype) {
  const isVideo = mimetype.startsWith("video/");
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "bella-seven-reels",
        resource_type: isVideo ? "video" : "image",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          type: isVideo ? "video" : "image",
        });
      }
    );
    stream.end(buffer);
  });
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeMedia(rawMedia) {
  if (!Array.isArray(rawMedia)) return [];
  return rawMedia
    .filter((m) => m && typeof m.url === "string" && m.url.trim())
    .map((m) => ({
      url: m.url.trim(),
      type: m.type === "video" ? "video" : "image",
    }));
}

function normalizeProductIds(rawIds) {
  if (!Array.isArray(rawIds)) return [];
  return rawIds.filter((id) => mongoose.isValidObjectId(id));
}

// ADMIN: Upload reel image or video to Cloudinary
router.post("/upload", adminAuth, (req, res) => {
  upload.single("media")(req, res, async (multerErr) => {
    if (multerErr) {
      return res.status(400).json({
        success: false,
        message: multerErr.message || "Invalid media file.",
      });
    }

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "No file uploaded.",
        });
      }

      const uploaded = await uploadMediaToCloudinary(
        req.file.buffer,
        req.file.mimetype
      );

      return res.json({
        success: true,
        url: uploaded.url,
        type: uploaded.type,
      });
    } catch (err) {
      const detail = err?.error?.message || err?.message || "Media upload failed";
      console.error("REEL UPLOAD ERROR:", detail, err);
      return res.status(500).json({
        success: false,
        message: `Media upload failed: ${detail}`,
      });
    }
  });
});

// PUBLIC: Get active reels with populated linked products
router.get("/", async (req, res) => {
  try {
    const reels = await Reel.find({ active: true })
      .sort({ displayOrder: 1, createdAt: 1 })
      .populate("productIds", "_id name price discountPrice images stock category")
      .lean();

    const formatted = reels.map((r) => ({
      ...r,
      products: Array.isArray(r.productIds) ? r.productIds.filter(Boolean) : [],
    }));

    return res.json({
      success: true,
      reels: formatted,
    });
  } catch (err) {
    console.error("GET REELS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load reels.",
    });
  }
});

// ADMIN: Get all reels
router.get("/admin/all", adminAuth, async (req, res) => {
  try {
    const reels = await Reel.find()
      .sort({ displayOrder: 1, createdAt: 1 })
      .populate("productIds", "_id name price discountPrice images stock category")
      .lean();

    const formatted = reels.map((r) => ({
      ...r,
      products: Array.isArray(r.productIds) ? r.productIds.filter(Boolean) : [],
    }));

    return res.json({
      success: true,
      reels: formatted,
    });
  } catch (err) {
    console.error("ADMIN GET REELS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load reels.",
    });
  }
});

// ADMIN: Create reel
router.post("/", adminAuth, async (req, res) => {
  try {
    const eyebrow = cleanString(req.body.eyebrow) || "SPOTTED ON";
    const title = cleanString(req.body.title);
    const instagramUrl = cleanString(req.body.instagramUrl);
    const media = normalizeMedia(req.body.media);
    const productIds = normalizeProductIds(req.body.productIds);
    const parsedOrder = Number(req.body.displayOrder);
    const active = req.body.active !== false;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: "Reel title / name is required.",
      });
    }

    if (media.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least one photo or video.",
      });
    }

    const displayOrder = Number.isFinite(parsedOrder)
      ? parsedOrder
      : (await Reel.countDocuments()) + 1;

    const reel = await Reel.create({
      eyebrow,
      title,
      instagramUrl,
      media,
      productIds,
      displayOrder,
      active,
    });

    return res.status(201).json({
      success: true,
      message: "Reel created successfully!",
      reel,
    });
  } catch (err) {
    console.error("CREATE REEL ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to create reel.",
    });
  }
});

// ADMIN: Update reel
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reel ID.",
      });
    }

    const reel = await Reel.findById(id);
    if (!reel) {
      return res.status(404).json({
        success: false,
        message: "Reel not found.",
      });
    }

    if (req.body.title !== undefined) {
      const nextTitle = cleanString(req.body.title);
      if (!nextTitle) {
        return res.status(400).json({
          success: false,
          message: "Reel title cannot be empty.",
        });
      }
      reel.title = nextTitle;
    }

    if (req.body.eyebrow !== undefined) {
      reel.eyebrow = cleanString(req.body.eyebrow) || "SPOTTED ON";
    }

    if (req.body.instagramUrl !== undefined) {
      reel.instagramUrl = cleanString(req.body.instagramUrl);
    }

    if (req.body.media !== undefined) {
      const nextMedia = normalizeMedia(req.body.media);
      if (nextMedia.length === 0) {
        return res.status(400).json({
          success: false,
          message: "At least one photo or video is required.",
        });
      }
      reel.media = nextMedia;
    }

    if (req.body.productIds !== undefined) {
      reel.productIds = normalizeProductIds(req.body.productIds);
    }

    if (req.body.displayOrder !== undefined && req.body.displayOrder !== "") {
      const parsedOrder = Number(req.body.displayOrder);
      if (Number.isFinite(parsedOrder)) {
        reel.displayOrder = parsedOrder;
      }
    }

    if (typeof req.body.active === "boolean") {
      reel.active = req.body.active;
    }

    await reel.save();

    return res.json({
      success: true,
      message: "Reel updated successfully!",
      reel,
    });
  } catch (err) {
    console.error("UPDATE REEL ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update reel.",
    });
  }
});

// ADMIN: Delete reel
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reel ID.",
      });
    }

    const deleted = await Reel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Reel not found.",
      });
    }

    return res.json({
      success: true,
      message: "Reel deleted successfully!",
    });
  } catch (err) {
    console.error("DELETE REEL ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to delete reel.",
    });
  }
});

module.exports = router;

