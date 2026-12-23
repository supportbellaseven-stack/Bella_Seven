const express = require("express");
const mongoose = require("mongoose");
const SizeGuide = require("../models/SizeGuide");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

const DEFAULT_SIZE_GUIDES = [
  {
    title: "Ring Size Guide",
    description:
      "Measure your finger perfectly for a luxurious and comfortable ring fit.",
    steps: [
      "Wrap thread around finger",
      "Mark the meeting point",
      "Measure using ruler",
    ],
    image: "/images/image/ring mesurment.jpg",
    buttonText: "View Ring Guide",
    buttonLink: "",
    displayOrder: 1,
    active: true,
  },
  {
    title: "Necklace Guide",
    description:
      "Discover ideal necklace lengths for every outfit and neckline.",
    steps: ['Choker - 14"', 'Princess - 18"', 'Opera - 30"'],
    image: "/images/image/necklace mesurment.jpg",
    buttonText: "View Necklace Guide",
    buttonLink: "",
    displayOrder: 2,
    active: true,
  },
  {
    title: "Bangle Guide",
    description:
      "Measure your hand size accurately for the perfect bangle fit.",
    steps: [
      "Bring thumb & finger together",
      "Measure widest part",
      "Match with size chart",
    ],
    image: "/images/image/bangels mesurment.jpg",
    buttonText: "View Bangle Guide",
    buttonLink: "",
    displayOrder: 3,
    active: true,
  },
];

let seedPromise = null;

function ensureDefaultSizeGuides() {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const count = await SizeGuide.countDocuments();
        if (count === 0) {
          await SizeGuide.insertMany(DEFAULT_SIZE_GUIDES);
          console.log("Default size guides seeded (3 guides)");
        }
      } catch (err) {
        console.error("Size guide seed error:", err.message);
        seedPromise = null;
      }
    })();
  }
  return seedPromise;
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeSteps(rawSteps) {
  if (Array.isArray(rawSteps)) {
    return rawSteps.map((s) => cleanString(s)).filter(Boolean);
  }
  if (typeof rawSteps === "string") {
    return rawSteps
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

// PUBLIC: Get active size guides for homepage
router.get("/", async (req, res) => {
  try {
    await ensureDefaultSizeGuides();

    const guides = await SizeGuide.find({ active: true })
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      guides,
    });
  } catch (err) {
    console.error("GET SIZE GUIDES ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load size guides.",
    });
  }
});

// ADMIN: Get all size guides
router.get("/admin/all", adminAuth, async (req, res) => {
  try {
    await ensureDefaultSizeGuides();

    const guides = await SizeGuide.find()
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      guides,
    });
  } catch (err) {
    console.error("ADMIN GET SIZE GUIDES ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load size guides.",
    });
  }
});

// ADMIN: Create size guide
router.post("/", adminAuth, async (req, res) => {
  try {
    const title = cleanString(req.body.title);
    const description = cleanString(req.body.description);
    const image = cleanString(req.body.image);
    const buttonText = cleanString(req.body.buttonText) || "View Guide";
    const buttonLink = cleanString(req.body.buttonLink);
    const steps = normalizeSteps(req.body.steps);
    const parsedOrder = Number(req.body.displayOrder);
    const active = req.body.active !== false;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: "Guide title is required.",
      });
    }

    if (!image) {
      return res.status(400).json({
        success: false,
        message: "Guide image is required.",
      });
    }

    const displayOrder = Number.isFinite(parsedOrder)
      ? parsedOrder
      : (await SizeGuide.countDocuments()) + 1;

    const guide = await SizeGuide.create({
      title,
      description,
      steps,
      image,
      buttonText,
      buttonLink,
      displayOrder,
      active,
    });

    return res.status(201).json({
      success: true,
      message: "Size guide created successfully!",
      guide,
    });
  } catch (err) {
    console.error("CREATE SIZE GUIDE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to create size guide.",
    });
  }
});

// ADMIN: Update size guide
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid size guide ID.",
      });
    }

    const guide = await SizeGuide.findById(id);
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: "Size guide not found.",
      });
    }

    if (req.body.title !== undefined) {
      const nextTitle = cleanString(req.body.title);
      if (!nextTitle) {
        return res.status(400).json({
          success: false,
          message: "Guide title cannot be empty.",
        });
      }
      guide.title = nextTitle;
    }

    if (req.body.image !== undefined) {
      const nextImage = cleanString(req.body.image);
      if (!nextImage) {
        return res.status(400).json({
          success: false,
          message: "Guide image cannot be empty.",
        });
      }
      guide.image = nextImage;
    }

    if (req.body.description !== undefined) {
      guide.description = cleanString(req.body.description);
    }

    if (req.body.steps !== undefined) {
      guide.steps = normalizeSteps(req.body.steps);
    }

    if (req.body.buttonText !== undefined) {
      guide.buttonText = cleanString(req.body.buttonText) || "View Guide";
    }

    if (req.body.buttonLink !== undefined) {
      guide.buttonLink = cleanString(req.body.buttonLink);
    }

    if (req.body.displayOrder !== undefined && req.body.displayOrder !== "") {
      const parsedOrder = Number(req.body.displayOrder);
      if (Number.isFinite(parsedOrder)) {
        guide.displayOrder = parsedOrder;
      }
    }

    if (typeof req.body.active === "boolean") {
      guide.active = req.body.active;
    }

    await guide.save();

    return res.json({
      success: true,
      message: "Size guide updated successfully!",
      guide,
    });
  } catch (err) {
    console.error("UPDATE SIZE GUIDE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update size guide.",
    });
  }
});

// ADMIN: Delete size guide
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid size guide ID.",
      });
    }

    const deleted = await SizeGuide.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Size guide not found.",
      });
    }

    return res.json({
      success: true,
      message: "Size guide deleted successfully!",
    });
  } catch (err) {
    console.error("DELETE SIZE GUIDE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to delete size guide.",
    });
  }
});

module.exports = router;

