const express = require("express");
const mongoose = require("mongoose");
const Faq = require("../models/Faq");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

const DEFAULT_FAQS = [
  {
    question: "Do you offer Cash on Delivery?",
    answer:
      "Currently Bella Seven supports prepaid secure payments for a safer shopping experience.",
    displayOrder: 1,
    active: true,
  },
  {
    question: "How long does shipping take?",
    answer:
      "Orders are usually delivered within 3–5 business days across India.",
    displayOrder: 2,
    active: true,
  },
  {
    question: "Are Bella Seven products premium quality?",
    answer:
      "Yes. Every Bella Seven jewellery piece is carefully selected for premium finishing, elegance, and luxury aesthetics.",
    displayOrder: 3,
    active: true,
  },
  {
    question: "Can I return my order?",
    answer:
      "Yes, eligible products can be returned according to our returns policy.",
    displayOrder: 4,
    active: true,
  },
  {
    question: "How can I contact Bella Seven?",
    answer:
      "You can contact us through WhatsApp, Instagram, or our support email.",
    displayOrder: 5,
    active: true,
  },
];

let seedPromise = null;

function ensureDefaultFaqs() {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const count = await Faq.countDocuments();
        if (count === 0) {
          await Faq.insertMany(DEFAULT_FAQS);
          console.log("Default FAQs seeded (5 FAQs)");
        }
      } catch (err) {
        console.error("FAQ seed error:", err.message);
        seedPromise = null;
      }
    })();
  }
  return seedPromise;
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

// PUBLIC: Get active FAQs
router.get("/", async (req, res) => {
  try {
    await ensureDefaultFaqs();

    const faqs = await Faq.find({ active: true })
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      faqs,
    });
  } catch (err) {
    console.error("GET FAQS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load FAQs.",
    });
  }
});

// ADMIN: Get all FAQs
router.get("/admin/all", adminAuth, async (req, res) => {
  try {
    await ensureDefaultFaqs();

    const faqs = await Faq.find()
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      faqs,
    });
  } catch (err) {
    console.error("ADMIN GET FAQS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load FAQs.",
    });
  }
});

// ADMIN: Create FAQ
router.post("/", adminAuth, async (req, res) => {
  try {
    const question = cleanString(req.body.question);
    const answer = cleanString(req.body.answer);
    const parsedOrder = Number(req.body.displayOrder);
    const active = req.body.active !== false;

    if (!question) {
      return res.status(400).json({
        success: false,
        message: "Question is required.",
      });
    }

    if (!answer) {
      return res.status(400).json({
        success: false,
        message: "Answer is required.",
      });
    }

    const displayOrder = Number.isFinite(parsedOrder)
      ? parsedOrder
      : (await Faq.countDocuments()) + 1;

    const faq = await Faq.create({
      question,
      answer,
      displayOrder,
      active,
    });

    return res.status(201).json({
      success: true,
      message: "FAQ added successfully!",
      faq,
    });
  } catch (err) {
    console.error("CREATE FAQ ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to create FAQ.",
    });
  }
});

// ADMIN: Update FAQ
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid FAQ ID.",
      });
    }

    const faq = await Faq.findById(id);
    if (!faq) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found.",
      });
    }

    if (req.body.question !== undefined) {
      const nextQ = cleanString(req.body.question);
      if (!nextQ) {
        return res.status(400).json({
          success: false,
          message: "Question cannot be empty.",
        });
      }
      faq.question = nextQ;
    }

    if (req.body.answer !== undefined) {
      const nextA = cleanString(req.body.answer);
      if (!nextA) {
        return res.status(400).json({
          success: false,
          message: "Answer cannot be empty.",
        });
      }
      faq.answer = nextA;
    }

    if (req.body.displayOrder !== undefined && req.body.displayOrder !== "") {
      const parsedOrder = Number(req.body.displayOrder);
      if (Number.isFinite(parsedOrder)) {
        faq.displayOrder = parsedOrder;
      }
    }

    if (typeof req.body.active === "boolean") {
      faq.active = req.body.active;
    }

    await faq.save();

    return res.json({
      success: true,
      message: "FAQ updated successfully!",
      faq,
    });
  } catch (err) {
    console.error("UPDATE FAQ ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update FAQ.",
    });
  }
});

// ADMIN: Delete FAQ
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid FAQ ID.",
      });
    }

    const deleted = await Faq.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found.",
      });
    }

    return res.json({
      success: true,
      message: "FAQ deleted successfully!",
    });
  } catch (err) {
    console.error("DELETE FAQ ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to delete FAQ.",
    });
  }
});

module.exports = router;

