const mongoose = require("mongoose");

const productColorSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: "" },
    hex: { type: String, trim: true, default: "#0f2a25" },
    image: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: String,

    // Original price — website par cut hokar dikhegi
    price: {
      type: Number,
      required: true,
      min: 0,
    },

    // Discounted selling price — optional for existing products
    discountPrice: {
      type: Number,
      min: 0,
      default: null,
    },

    category: String,
    isAccessory: {
      type: Boolean,
      default: false,
    },
    groupSlug: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    images: [String],

    stock: {
      type: Number,
      required: true,
      default: 0,
    },

    isBestSeller: {
      type: Boolean,
      default: false,
    },

    isNewArrival: {
      type: Boolean,
      default: false,
    },

    isOnSale: {
      type: Boolean,
    },

    // Rich product details (optional, managed from Admin)
    description: {
      type: String,
      trim: true,
      default: "",
    },

    colors: {
      type: [productColorSchema],
      default: [],
    },

    details: {
      material: { type: String, trim: true, default: "" },
      plating: { type: String, trim: true, default: "" },
      stone: { type: String, trim: true, default: "" },
      finish: { type: String, trim: true, default: "" },
      inTheBox: { type: String, trim: true, default: "" },
      extra: { type: [String], default: [] },
    },

    sizeAndFit: {
      leftTitle: { type: String, trim: true, default: "" },
      leftSpecs: { type: [String], default: [] },
      rightTitle: { type: String, trim: true, default: "" },
      rightSpecs: { type: [String], default: [] },
      note: { type: String, trim: true, default: "" },
    },

    shippingAndReturn: {
      type: String,
      trim: true,
      default: "",
    },

    jewelleryCare: {
      type: String,
      trim: true,
      default: "",
    },

    additionalInfo: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Product", productSchema);
