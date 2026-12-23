const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const Blog = require("../models/Blog");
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
      "image/jpg",
      "image/pjpeg",
      "image/png",
      "image/x-png",
      "image/webp",
      "image/avif",
    ];
    if (allowed.includes((file.mimetype || "").toLowerCase())) return cb(null, true);
    return cb(new Error("Only JPG, PNG, WEBP, and AVIF images are allowed."));
  },
});

function uploadStreamOnce(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "bella-seven-blogs", resource_type: "image", timeout: 60000 },
      (error, result) => {
        if (error) return reject(error);
        if (!result || !result.secure_url) {
          return reject(new Error("Cloudinary did not return an image URL."));
        }
        resolve(result.secure_url);
      }
    );
    stream.on("error", reject);
    stream.end(buffer);
  });
}

async function uploadToCloudinary(buffer) {
  try {
    return await uploadStreamOnce(buffer);
  } catch (err) {
    const code = Number(err?.http_code);
    const isClientErr = Number.isFinite(code) && code >= 400 && code < 500;
    if (isClientErr) throw err;
    return await uploadStreamOnce(buffer);
  }
}

function cleanString(v) {
  return typeof v === "string" ? v.trim() : "";
}

function makeSlug(title) {
  return (
    cleanString(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `blog-${Date.now()}`
  );
}

function normalizeTags(rawTags) {
  if (Array.isArray(rawTags)) {
    return rawTags.map((t) => cleanString(t)).filter(Boolean);
  }
  if (typeof rawTags === "string") {
    return rawTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeSections(rawSections) {
  if (!Array.isArray(rawSections)) return [];
  return rawSections
    .map((sec) => {
      if (!sec || typeof sec !== "object") return null;
      const heading = cleanString(sec.heading);
      const body = cleanString(sec.body);
      const image = cleanString(sec.image);
      const rawPid = cleanString(sec.productId);
      const productId =
        rawPid && mongoose.isValidObjectId(rawPid) ? rawPid : null;
      const ctaLabel = cleanString(sec.ctaLabel) || "Shop Now";
      if (!heading && !body && !image) return null;
      return { heading, body, image, productId, ctaLabel };
    })
    .filter(Boolean);
}

// PUBLIC: Published blogs list
router.get("/", async (req, res) => {
  try {
    const filter = { published: true };
    const tag = cleanString(req.query.tag);
    if (tag) {
      filter.tags = { $regex: new RegExp(`^${tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") };
    }

    const blogs = await Blog.find(filter)
      .sort({ publishedAt: -1, createdAt: -1 })
      .populate("sections.productId", "_id name price discountPrice images category")
      .lean();

    return res.json({ success: true, blogs });
  } catch (err) {
    console.error("GET BLOGS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load blogs.",
    });
  }
});

// PUBLIC: Single blog by ID or slug
router.get("/single/:idOrSlug", async (req, res) => {
  try {
    const param = cleanString(req.params.idOrSlug);
    let blog = null;

    if (mongoose.isValidObjectId(param)) {
      blog = await Blog.findOne({ _id: param, published: true })
        .populate("sections.productId", "_id name price discountPrice images category")
        .lean();
    }

    if (!blog) {
      blog = await Blog.findOne({ slug: param, published: true })
        .populate("sections.productId", "_id name price discountPrice images category")
        .lean();
    }

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog article not found.",
      });
    }

    return res.json({ success: true, blog });
  } catch (err) {
    console.error("GET SINGLE BLOG ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load blog details.",
    });
  }
});

// ADMIN: List all blogs
router.get("/admin/all", adminAuth, async (_req, res) => {
  try {
    const blogs = await Blog.find()
      .sort({ createdAt: -1 })
      .populate("sections.productId", "_id name")
      .lean();

    return res.json({ success: true, blogs });
  } catch (err) {
    console.error("ADMIN GET BLOGS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load admin blogs.",
    });
  }
});

// ADMIN: Upload blog image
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
      if (
        !process.env.CLOUD_NAME?.trim() ||
        !process.env.API_KEY?.trim() ||
        !process.env.API_SECRET?.trim()
      ) {
        return res.status(500).json({
          success: false,
          message: "Cloudinary credentials are not configured on the server.",
        });
      }
      const url = await uploadToCloudinary(req.file.buffer);
      return res.json({ success: true, url });
    } catch (err) {
      console.error("BLOG UPLOAD ERROR:", err);
      const httpCode = Number(err?.http_code);
      const status =
        Number.isFinite(httpCode) && httpCode >= 400 && httpCode < 500
          ? httpCode
          : 500;
      return res.status(status).json({
        success: false,
        message: err?.message || "Failed to upload blog image.",
      });
    }
  });
});

// ADMIN: Create blog
router.post("/", adminAuth, async (req, res) => {
  try {
    const title = cleanString(req.body.title);
    const coverImage = cleanString(req.body.coverImage);
    if (!title) {
      return res.status(400).json({ success: false, message: "Blog title is required." });
    }
    if (!coverImage) {
      return res.status(400).json({ success: false, message: "Blog cover image is required." });
    }

    const blog = await Blog.create({
      title,
      slug: `${makeSlug(title)}-${Date.now().toString(36)}`,
      category: cleanString(req.body.category) || "Jewellery Journal",
      author: cleanString(req.body.author) || "Bella Seven",
      coverImage,
      intro: cleanString(req.body.intro),
      sectionHeading: cleanString(req.body.sectionHeading),
      tags: normalizeTags(req.body.tags),
      sections: normalizeSections(req.body.sections),
      published: req.body.published !== false,
      publishedAt: req.body.publishedAt ? new Date(req.body.publishedAt) : new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Blog article published!",
      blog,
    });
  } catch (err) {
    console.error("CREATE BLOG ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to create blog.",
    });
  }
});

// ADMIN: Update blog
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid blog ID." });
    }

    const blog = await Blog.findById(id);
    if (!blog) {
      return res.status(404).json({ success: false, message: "Blog not found." });
    }

    if (req.body.title !== undefined) {
      const nextTitle = cleanString(req.body.title);
      if (!nextTitle) {
        return res.status(400).json({ success: false, message: "Title cannot be empty." });
      }
      blog.title = nextTitle;
    }
    if (req.body.coverImage !== undefined) {
      const nextCover = cleanString(req.body.coverImage);
      if (!nextCover) {
        return res.status(400).json({ success: false, message: "Cover image cannot be empty." });
      }
      blog.coverImage = nextCover;
    }
    if (req.body.category !== undefined) blog.category = cleanString(req.body.category) || "Jewellery Journal";
    if (req.body.author !== undefined) blog.author = cleanString(req.body.author) || "Bella Seven";
    if (req.body.intro !== undefined) blog.intro = cleanString(req.body.intro);
    if (req.body.sectionHeading !== undefined) blog.sectionHeading = cleanString(req.body.sectionHeading);
    if (req.body.tags !== undefined) blog.tags = normalizeTags(req.body.tags);
    if (req.body.sections !== undefined) blog.sections = normalizeSections(req.body.sections);
    if (typeof req.body.published === "boolean") blog.published = req.body.published;

    await blog.save();
    return res.json({ success: true, message: "Blog updated!", blog });
  } catch (err) {
    console.error("UPDATE BLOG ERROR:", err);
    return res.status(500).json({ success: false, message: "Unable to update blog." });
  }
});

// ADMIN: Delete blog
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid blog ID." });
    }
    const deleted = await Blog.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Blog not found." });
    }
    return res.json({ success: true, message: "Blog deleted!" });
  } catch (err) {
    console.error("DELETE BLOG ERROR:", err);
    return res.status(500).json({ success: false, message: "Unable to delete blog." });
  }
});

module.exports = router;

