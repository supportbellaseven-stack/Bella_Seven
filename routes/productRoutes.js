console.log("🔥 productRoutes loaded");

const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const express = require("express");
const Product = require("../models/Product");
const adminAuth = require("../middleware/adminAuth");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    return cb(
      new Error("Only JPG, PNG, WEBP and AVIF images are allowed.")
    );
  },
});


cloudinary.config({
  cloud_name: process.env.CLOUD_NAME?.trim(),
  api_key: process.env.API_KEY?.trim(),
  api_secret: process.env.API_SECRET?.trim(),
});

const router = express.Router();

function uploadBufferToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "bella-seven",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

// IMAGE UPLOAD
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
          message: "No file uploaded",
        });
      }

      const result = await uploadBufferToCloudinary(req.file.buffer);

      return res.json({
        success: true,
        url: result.secure_url,
      });
    } catch (err) {
      const detail = err?.error?.message || err?.message || "Image upload failed";
      console.error("UPLOAD ERROR:", detail, err);

      return res.status(500).json({
        success: false,
        message: `Image upload failed: ${detail}`,
      });
    }
  });
});


function cleanText(val) {
  return typeof val === "string" ? val.trim() : "";
}

function normalizeSpecs(val) {
  if (Array.isArray(val)) {
    return val.map((s) => cleanText(s)).filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeColors(rawColors) {
  if (!Array.isArray(rawColors)) return [];
  return rawColors
    .map((c) => {
      if (!c || typeof c !== "object") return null;
      const name = cleanText(c.name);
      const hex = cleanText(c.hex) || "#0f2a25";
      const image = cleanText(c.image);
      if (!name) return null;
      return { name, hex, image };
    })
    .filter(Boolean);
}

function extractRichFields(body) {
  const rich = {};

  if (body.description !== undefined) {
    rich.description = cleanText(body.description);
  }

  if (body.colors !== undefined) {
    rich.colors = normalizeColors(body.colors);
  }

  if (body.details && typeof body.details === "object") {
    rich.details = {
      material: cleanText(body.details.material),
      plating: cleanText(body.details.plating),
      stone: cleanText(body.details.stone),
      finish: cleanText(body.details.finish),
      inTheBox: cleanText(body.details.inTheBox),
      extra: normalizeSpecs(body.details.extra),
    };
  }

  if (body.sizeAndFit && typeof body.sizeAndFit === "object") {
    rich.sizeAndFit = {
      leftTitle: cleanText(body.sizeAndFit.leftTitle),
      leftSpecs: normalizeSpecs(body.sizeAndFit.leftSpecs),
      rightTitle: cleanText(body.sizeAndFit.rightTitle),
      rightSpecs: normalizeSpecs(body.sizeAndFit.rightSpecs),
      note: cleanText(body.sizeAndFit.note),
    };
  }

  if (body.shippingAndReturn !== undefined) {
    rich.shippingAndReturn = cleanText(body.shippingAndReturn);
  }

  if (body.jewelleryCare !== undefined) {
    rich.jewelleryCare = cleanText(body.jewelleryCare);
  }

  if (body.additionalInfo !== undefined) {
    rich.additionalInfo = cleanText(body.additionalInfo);
  }

  return rich;
}

// ADD PRODUCT
router.post("/add", adminAuth, async (req, res) => {
  try {
    const {
      name,
      price,
      discountPrice: rawDiscountPrice,
      category,
      isAccessory,
      groupSlug,
      images,
      stock,
      isBestSeller,
      isNewArrival,
      isOnSale,
    } = req.body;

    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanCategory =
      typeof category === "string" ? category.trim() : "";

    const originalPrice = Number(price);
    const stockQuantity = Number(stock);

    const salePrice =
      rawDiscountPrice === null ||
        rawDiscountPrice === undefined ||
        rawDiscountPrice === ""
        ? null
        : Number(rawDiscountPrice);

    if (
      !cleanName ||
      !cleanCategory ||
      !Number.isFinite(originalPrice) ||
      originalPrice <= 0 ||
      !Array.isArray(images) ||
      images.length === 0 ||
      images.length > 8 ||
      images.some(
        (image) => typeof image !== "string" || !image.trim()
      )
    ) {
      return res.status(400).json({
        message: "Please enter valid product details and upload images (up to 8).",
      });
    }

    if (
      salePrice !== null &&
      (
        !Number.isFinite(salePrice) ||
        salePrice <= 0 ||
        salePrice >= originalPrice
      )
    ) {
      return res.status(400).json({
        message: "Discounted price must be lower than original price.",
      });
    }

    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      return res.status(400).json({
        message: "Stock must be a whole number greater than or equal to zero.",
      });
    }

    const richFields = extractRichFields(req.body);

    const cleanGroupSlug =
      typeof groupSlug === "string" &&
      groupSlug.trim() &&
      groupSlug.trim().toLowerCase() !== "normal"
        ? groupSlug.trim().toLowerCase()
        : isAccessory === true || isAccessory === "true"
          ? "accessories"
          : "";

    const product = new Product({
      name: cleanName,
      price: originalPrice,
      discountPrice: salePrice,
      category: cleanCategory,
      groupSlug: cleanGroupSlug,
      isAccessory: cleanGroupSlug === "accessories",
      images: images.map((image) => image.trim()),
      stock: stockQuantity,
      isBestSeller: isBestSeller === true,
      isNewArrival: isNewArrival === true,
      isOnSale: isOnSale === true,
      ...richFields,
    });

    await product.save();

    return res.status(201).json({
      success: true,
      message: "Product added successfully!",
      productId: product._id,
    });
  } catch (err) {
    console.error("ADD PRODUCT ERROR:", err);

    return res.status(500).json({
      success: false,
      message: "Unable to add product. Please try again.",
    });
  }
});


// 🔥 GET ALL PRODUCTS
router.get("/", async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    console.error("GET PRODUCTS ERROR:", err.message);
    res.status(500).json({
      success: false,
      message: "Unable to load products. Please check database connection.",
    });
  }
});

// 🔥 GET SINGLE PRODUCT (IMPORTANT)
router.get("/single/:id", async (req, res) => {
  try {
    console.log("🔥 single ROUTE HIT");
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔥 UPDATE
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const updatePayload = { ...req.body, ...extractRichFields(req.body) };
    if (typeof req.body.isOnSale === "boolean") {
      updatePayload.isOnSale = req.body.isOnSale;
    }
    if (req.body.groupSlug !== undefined) {
      const nextGroup =
        typeof req.body.groupSlug === "string"
          ? req.body.groupSlug.trim().toLowerCase()
          : "";
      updatePayload.groupSlug =
        nextGroup === "normal" || nextGroup === "none" ? "" : nextGroup;
      updatePayload.isAccessory = updatePayload.groupSlug === "accessories";
    } else if (req.body.isAccessory !== undefined) {
      const acc = req.body.isAccessory === true || req.body.isAccessory === "true";
      updatePayload.isAccessory = acc;
      updatePayload.groupSlug = acc ? "accessories" : "";
    }
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      updatePayload,
      { new: true }
    );
    res.json({ success: true, message: "Product updated", product: updated });
  } catch (err) {
    console.error("UPDATE PRODUCT ERROR:", err);
    res.status(500).json({ success: false, message: "Unable to update product." });
  }
});

// ADMIN: Quick toggle On Sale / Discount status
router.patch("/toggle-sale/:id", adminAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }
    const nextSaleState =
      typeof req.body?.isOnSale === "boolean"
        ? req.body.isOnSale
        : !(product.isOnSale === true);
    product.isOnSale = nextSaleState;
    await product.save();
    return res.json({
      success: true,
      isOnSale: product.isOnSale,
      message: product.isOnSale
        ? "Marked as On Sale / Discounted"
        : "Removed from On Sale filter",
      product,
    });
  } catch (err) {
    console.error("TOGGLE SALE ERROR:", err);
    return res.status(500).json({ success: false, message: "Unable to toggle sale status." });
  }
});

// 🔥 DELETE
router.delete("/:id", adminAuth, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: "Product deleted" });
});

// ==========================================
// INVENTORY OVERVIEW
// ==========================================

router.get("/inventory", adminAuth, async (req, res) => {
  try {
    const products = await Product.find();

    const totalProducts = products.length;

    const totalStockUnits = products.reduce(
      (sum, product) => sum + Number(product.stock || 0),
      0
    );

    const inStockProducts = products.filter(
      (product) => Number(product.stock || 0) > 5
    ).length;

    const lowStockProducts = products.filter(
      (product) =>
        Number(product.stock || 0) > 0 &&
        Number(product.stock || 0) <= 5
    ).length;

    const outOfStockProducts = products.filter(
      (product) => Number(product.stock || 0) === 0
    ).length;

    const lowStockItems = products
      .filter(
        (product) =>
          Number(product.stock || 0) <= 5
      )
      .map((product) => ({
        _id: product._id,
        name: product.name,
        category: product.category,
        stock: Number(product.stock || 0),
        price: product.price,
        images: product.images,
      }));

    res.json({
      success: true,

      inventory: {
        totalProducts,
        totalStockUnits,
        inStockProducts,
        lowStockProducts,
        outOfStockProducts,
        lowStockItems,
      },
    });
  } catch (err) {
    console.error("🔥 INVENTORY ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Unable to load inventory",
      error: err.message,
    });
  }
});

module.exports = router;
