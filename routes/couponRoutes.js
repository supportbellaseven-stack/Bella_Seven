const express = require("express");
const router = express.Router();
const Coupon = require("../models/Coupon");
const adminAuth = require("../middleware/adminAuth");
const userAuth = require("../middleware/userAuth");
const { calculateOrderPricing } = require("../services/pricingService");

function parseExpiryEndOfDay(rawExpiry) {
  if (!rawExpiry) return null;
  const str = String(rawExpiry).trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return new Date(`${str}T23:59:59.999Z`);
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function validateCouponPayload(body) {
  const { code, type, value, expiry, minOrder, active, showOnHomepage } = body || {};

  const cleanCode = typeof code === "string" ? code.trim().toUpperCase() : "";
  if (!cleanCode) {
    return { error: "Coupon code is required" };
  }
  if (!type || !["percent", "flat"].includes(type)) {
    return { error: "Invalid coupon type. Must be percent or flat." };
  }

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return { error: "Coupon value must be greater than 0" };
  }
  if (type === "percent" && numericValue > 100) {
    return { error: "Percentage discount cannot exceed 100%" };
  }

  const numericMinOrder = minOrder === undefined || minOrder === "" ? 0 : Number(minOrder);
  if (!Number.isFinite(numericMinOrder) || numericMinOrder < 0) {
    return { error: "Minimum order cannot be negative" };
  }

  return {
    data: {
      code: cleanCode,
      type,
      value: numericValue,
      expiry: parseExpiryEndOfDay(expiry),
      minOrder: numericMinOrder,
      active: active !== undefined ? Boolean(active) : true,
      ...(showOnHomepage !== undefined ? { showOnHomepage: Boolean(showOnHomepage) } : {}),
    },
  };
}

// CREATE COUPON (admin use)
router.post("/create", adminAuth, async (req, res) => {
  try {
    const parsed = validateCouponPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
      });
    }

    const coupon = await Coupon.create(parsed.data);

    return res.status(201).json({
      success: true,
      message: "Coupon created successfully",
      coupon,
    });
  } catch (err) {
    console.error("🔥 CREATE COUPON ERROR:", err);

    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Coupon code already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: err.message || "Unable to create coupon",
    });
  }
});

// PUBLIC - GET ACTIVE AVAILABLE COUPONS FOR CHECKOUT
router.get("/available", async (_req, res) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      active: true,
      $or: [
        { expiry: null },
        { expiry: { $exists: false } },
        { expiry: { $gte: now } },
      ],
    })
      .select("code type value minOrder expiry")
      .sort({ _id: -1 })
      .lean();

    return res.json({
      success: true,
      coupons,
    });
  } catch (err) {
    console.error("🔥 AVAILABLE COUPONS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load available coupons",
    });
  }
});


// APPLY COUPON - SERVER VERIFIED PRICING
router.post("/apply", userAuth, async (req, res) => {
  try {
    const { code, items } = req.body;
    const userId = req.user.userId;

    if (
      typeof code !== "string" ||
      !code.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Coupon code and cart items are required",
      });
    }

    const pricing = await calculateOrderPricing({
      items,
      couponCode: code.trim().toUpperCase(),
      userId,
    });

    if (!pricing.coupon) {
      return res.status(400).json({
        success: false,
        message: "Coupon could not be applied",
      });
    }

    return res.json({
      success: true,
      message: "Coupon applied successfully",
      discount: pricing.discount,
      subtotal: pricing.subtotal,
      gst: pricing.gst,
      totalAmount: pricing.totalAmount,
      coupon: pricing.coupon,
    });

  } catch (err) {
    console.error("COUPON APPLY ERROR:", err);

    const clientErrors = [
      "Invalid coupon",
      "Coupon expired",
      "Minimum order",
      "Coupon already used",
      "Product not found",
      "Invalid product",
      "Invalid quantity",
    ];

    const isClientError = clientErrors.some((message) =>
      err.message.toLowerCase().includes(message.toLowerCase())
    );

    return res.status(isClientError ? 400 : 500).json({
      success: false,
      message: isClientError
        ? err.message
        : "Unable to apply coupon. Please try again.",
    });
  }
});

// ____________________________________________________

// ==========================================
// ADMIN - GET ALL COUPONS
// ==========================================

router.get("/admin/all", adminAuth, async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ _id: -1 });

    res.json({
      success: true,
      coupons,
    });
  } catch (err) {
    console.error("🔥 ADMIN COUPONS LOAD ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Unable to load coupons",
    });
  }
});


// ==========================================
// ADMIN - UPDATE COUPON
// ==========================================

router.put("/admin/:id", adminAuth, async (req, res) => {
  try {
    const parsed = validateCouponPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
      });
    }

    const coupon = await Coupon.findByIdAndUpdate(
      req.params.id,
      parsed.data,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    res.json({
      success: true,
      message: "Coupon updated successfully",
      coupon,
    });
  } catch (err) {
    console.error("🔥 COUPON UPDATE ERROR:", err);

    // Duplicate coupon code
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Coupon code already exists",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update coupon",
    });
  }
});


// ==========================================
// ADMIN - TOGGLE COUPON ACTIVE / INACTIVE
// ==========================================

router.patch("/admin/:id/toggle", adminAuth, async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    coupon.active = !coupon.active;

    await coupon.save();

    res.json({
      success: true,
      message: coupon.active
        ? "Coupon activated"
        : "Coupon deactivated",
      coupon,
    });
  } catch (err) {
    console.error("🔥 COUPON TOGGLE ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Unable to change coupon status",
    });
  }
});


// ==========================================
// ADMIN - DELETE COUPON
// ==========================================

router.delete("/admin/:id", adminAuth, async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    res.json({
      success: true,
      message: "Coupon deleted successfully",
    });
  } catch (err) {
    console.error("🔥 COUPON DELETE ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Unable to delete coupon",
    });
  }
});

// ==========================================
// HOMEPAGE - GET FEATURED COUPON
// ==========================================

router.get("/homepage-offer", async (req, res) => {
  try {
    const now = new Date();
    const coupon = await Coupon.findOne({
      active: true,
      showOnHomepage: true,
      $or: [
        { expiry: null },
        { expiry: { $exists: false } },
        { expiry: { $gte: now } },
      ],
    }).sort({ _id: -1 });

    // No active non-expired homepage offer
    if (!coupon) {
      return res.json({
        success: true,
        offer: null,
      });
    }

    res.json({
      success: true,

      offer: {
        _id: coupon._id,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        minOrder: coupon.minOrder,
        expiry: coupon.expiry,
      },
    });

  } catch (err) {
    console.error(
      "🔥 HOMEPAGE OFFER ERROR:",
      err
    );

    res.status(500).json({
      success: false,
      message: "Unable to load homepage offer",
    });
  }
});

// ==========================================
// ADMIN - SET HOMEPAGE COUPON
// ==========================================

router.patch("/admin/:id/homepage", adminAuth, async (req, res) => {
  try {
    const coupon = await Coupon.findById(
      req.params.id
    );

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    // Pehle sab coupons ko homepage se remove karo
    await Coupon.updateMany(
      {},
      {
        $set: {
          showOnHomepage: false,
        },
      }
    );

    // Selected coupon ko homepage par enable karo
    coupon.showOnHomepage = true;

    await coupon.save();

    res.json({
      success: true,
      message:
        "Homepage offer updated successfully",
      coupon,
    });

  } catch (err) {
    console.error(
      "🔥 SET HOMEPAGE OFFER ERROR:",
      err
    );

    res.status(500).json({
      success: false,
      message:
        "Unable to set homepage offer",
    });
  }
}
);

router.patch("/admin/:id/homepage/remove", adminAuth, async (req, res) => {
  try {
    const coupon = await Coupon.findById(
      req.params.id
    );

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    coupon.showOnHomepage = false;

    await coupon.save();

    res.json({
      success: true,
      message:
        "Homepage offer removed successfully",
    });

  } catch (err) {
    console.error(
      "🔥 REMOVE HOMEPAGE OFFER ERROR:",
      err
    );

    res.status(500).json({
      success: false,
      message:
        "Unable to remove homepage offer",
    });
  }
}
);

module.exports = router;
