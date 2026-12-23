const express = require("express");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const HeroConfig = require("../models/HeroConfig");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME?.trim(),
  api_key: process.env.API_KEY?.trim(),
  api_secret: process.env.API_SECRET?.trim(),
});

const uploadVideo = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ["video/mp4", "video/webm", "video/quicktime"];
    if (allowed.includes((file.mimetype || "").toLowerCase())) {
      return cb(null, true);
    }
    return cb(new Error("Only MP4, WEBM, and MOV videos are allowed."));
  },
});

const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/jpg",
      "image/pjpeg",
      "image/png",
      "image/x-png",
      "image/webp",
      "image/avif",
    ];
    if (allowed.includes((file.mimetype || "").toLowerCase())) {
      return cb(null, true);
    }
    return cb(new Error("Only JPG, PNG, WEBP, and AVIF images are allowed."));
  },
});

function uploadBufferToCloudinary(buffer, resourceType) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "bella-seven-hero",
        resource_type: resourceType,
        timeout: resourceType === "video" ? 120000 : 60000,
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result || !result.secure_url) {
          return reject(new Error("Cloudinary did not return a URL."));
        }
        resolve(result.secure_url);
      }
    );
    stream.on("error", reject);
    stream.end(buffer);
  });
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function defaultHeroPayload() {
  return {
    leftVideoUrl: "/images/video/hero-video1.mp4",
    rightMode: "text",
    rightImageUrl: "",
    rightImageLink: "",
    rightHeading: "Timeless Elegance",
    rightSubtitle: "Discover Jewellery that Defines You",
    rightButtonText: "Shop Now",
  };
}

// PUBLIC: Get homepage hero config
router.get("/", async (_req, res) => {
  try {
    const doc = await HeroConfig.findOne({ key: "main" }).lean();
    const hero = doc
      ? {
          leftVideoUrl: doc.leftVideoUrl || "/images/video/hero-video1.mp4",
          rightMode: doc.rightMode === "image" && doc.rightImageUrl ? "image" : "text",
          rightImageUrl: doc.rightImageUrl || "",
          rightImageLink: doc.rightImageLink || "",
          rightHeading: doc.rightHeading || "Timeless Elegance",
          rightSubtitle: doc.rightSubtitle || "Discover Jewellery that Defines You",
          rightButtonText: doc.rightButtonText || "Shop Now",
        }
      : defaultHeroPayload();

    return res.json({ success: true, hero });
  } catch (err) {
    console.error("GET HERO ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load hero configuration.",
    });
  }
});

// ADMIN: Upload Hero Left Video
router.post("/upload-video", adminAuth, (req, res) => {
  uploadVideo.single("video")(req, res, async (multerErr) => {
    if (multerErr) {
      return res.status(400).json({
        success: false,
        message: multerErr.message || "Invalid video upload.",
      });
    }

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a video file.",
        });
      }

      const url = await uploadBufferToCloudinary(req.file.buffer, "video");
      return res.json({ success: true, url });
    } catch (err) {
      console.error("HERO VIDEO UPLOAD ERROR:", err);
      const code = Number(err?.http_code);
      return res.status(code >= 400 && code < 500 ? code : 500).json({
        success: false,
        message: err?.message || "Failed to upload hero video.",
      });
    }
  });
});

// ADMIN: Upload Hero Right Image
router.post("/upload-image", adminAuth, (req, res) => {
  uploadImage.single("image")(req, res, async (multerErr) => {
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

      const url = await uploadBufferToCloudinary(req.file.buffer, "image");
      return res.json({ success: true, url });
    } catch (err) {
      console.error("HERO IMAGE UPLOAD ERROR:", err);
      const code = Number(err?.http_code);
      return res.status(code >= 400 && code < 500 ? code : 500).json({
        success: false,
        message: err?.message || "Failed to upload hero image.",
      });
    }
  });
});

// ADMIN: Save Hero Left & Hero Right settings
router.put("/", adminAuth, async (req, res) => {
  try {
    const leftVideoUrl =
      cleanString(req.body.leftVideoUrl) || "/images/video/hero-video1.mp4";
    const rightImageUrl = cleanString(req.body.rightImageUrl);
    const requestedMode = req.body.rightMode === "image" ? "image" : "text";
    const rightMode = requestedMode === "image" && rightImageUrl ? "image" : "text";

    if (requestedMode === "image" && !rightImageUrl) {
      return res.status(400).json({
        success: false,
        message: "Please upload or paste a Hero Right image before selecting Image mode.",
      });
    }

    const update = {
      key: "main",
      leftVideoUrl,
      rightMode,
      rightImageUrl,
      rightImageLink: cleanString(req.body.rightImageLink),
      rightHeading: cleanString(req.body.rightHeading) || "Timeless Elegance",
      rightSubtitle:
        cleanString(req.body.rightSubtitle) || "Discover Jewellery that Defines You",
      rightButtonText: cleanString(req.body.rightButtonText) || "Shop Now",
    };

    const hero = await HeroConfig.findOneAndUpdate(
      { key: "main" },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.json({
      success: true,
      message: "Hero section updated successfully!",
      hero,
    });
  } catch (err) {
    console.error("SAVE HERO ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to save hero settings.",
    });
  }
});

module.exports = router;

