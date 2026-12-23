const express = require("express");
const mongoose = require("mongoose");
const Banner = require("../models/Banner");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizePlacement(value) {
  const cleaned = cleanString(value).toLowerCase();
  if (!cleaned || cleaned === "home" || cleaned === "normal") return "home";
  return cleaned;
}

// PUBLIC: Get active banners for homepage/shop or any dynamic group page
router.get("/", async (req, res) => {
  try {
    const requestedPlacement = cleanString(req.query.placement).toLowerCase();
    const filter =
      requestedPlacement && requestedPlacement !== "home"
        ? { active: true, placement: requestedPlacement }
        : {
            active: true,
            $or: [
              { placement: "home" },
              { placement: "" },
              { placement: { $exists: false } },
            ],
          };

    const banners = await Banner.find(filter)
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      banners,
    });
  } catch (err) {
    console.error("GET BANNERS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load banners.",
    });
  }
});

// ADMIN: Get all banners
router.get("/admin/all", adminAuth, async (req, res) => {
  try {
    const banners = await Banner.find()
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      banners,
    });
  } catch (err) {
    console.error("ADMIN GET BANNERS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load banners.",
    });
  }
});

// ADMIN: Create banner
router.post("/", adminAuth, async (req, res) => {
  try {
    const image = cleanString(req.body.image);
    const title = cleanString(req.body.title);
    const subtitle = cleanString(req.body.subtitle);
    const buttonText = cleanString(req.body.buttonText);
    const link = cleanString(req.body.link);
    const parsedOrder = Number(req.body.displayOrder);
    const active = req.body.active !== false;
    const placement = normalizePlacement(req.body.placement);

    if (!image) {
      return res.status(400).json({
        success: false,
        message: "Banner image is required.",
      });
    }

    const displayOrder = Number.isFinite(parsedOrder)
      ? parsedOrder
      : (await Banner.countDocuments()) + 1;

    const banner = await Banner.create({
      title,
      subtitle,
      buttonText,
      link,
      image,
      displayOrder,
      active,
      placement,
    });

    return res.status(201).json({
      success: true,
      message: "Banner added successfully!",
      banner,
    });
  } catch (err) {
    console.error("CREATE BANNER ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to create banner.",
    });
  }
});

// ADMIN: Update banner
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid banner ID.",
      });
    }

    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({
        success: false,
        message: "Banner not found.",
      });
    }

    if (req.body.image !== undefined) {
      const nextImg = cleanString(req.body.image);
      if (!nextImg) {
        return res.status(400).json({
          success: false,
          message: "Banner image cannot be empty.",
        });
      }
      banner.image = nextImg;
    }

    if (req.body.title !== undefined) banner.title = cleanString(req.body.title);
    if (req.body.subtitle !== undefined)
      banner.subtitle = cleanString(req.body.subtitle);
    if (req.body.buttonText !== undefined)
      banner.buttonText = cleanString(req.body.buttonText);
    if (req.body.link !== undefined) banner.link = cleanString(req.body.link);

    if (req.body.displayOrder !== undefined && req.body.displayOrder !== "") {
      const parsedOrder = Number(req.body.displayOrder);
      if (Number.isFinite(parsedOrder)) {
        banner.displayOrder = parsedOrder;
      }
    }

    if (typeof req.body.active === "boolean") {
      banner.active = req.body.active;
    }

    if (req.body.placement !== undefined) {
      banner.placement = normalizePlacement(req.body.placement);
    }

    await banner.save();

    return res.json({
      success: true,
      message: "Banner updated successfully!",
      banner,
    });
  } catch (err) {
    console.error("UPDATE BANNER ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update banner.",
    });
  }
});

// ADMIN: Delete banner
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid banner ID.",
      });
    }

    const deleted = await Banner.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Banner not found.",
      });
    }

    return res.json({
      success: true,
      message: "Banner deleted successfully!",
    });
  } catch (err) {
    console.error("DELETE BANNER ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to delete banner.",
    });
  }
});

module.exports = router;

