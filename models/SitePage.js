const mongoose = require("mongoose");

const pageSectionSchema = new mongoose.Schema(
  {
    heading: {
      type: String,
      trim: true,
      default: "",
    },
    body: {
      type: String,
      trim: true,
      default: "",
    },
    bullets: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const sitePageSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    eyebrow: {
      type: String,
      trim: true,
      default: "",
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    subtitle: {
      type: String,
      trim: true,
      default: "",
    },

    lastUpdated: {
      type: String,
      trim: true,
      default: "",
    },

    sections: {
      type: [pageSectionSchema],
      default: [],
    },

    contactInfo: {
      email: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      address: { type: String, trim: true, default: "" },
      hours: { type: String, trim: true, default: "" },
      whatsappNumber: { type: String, trim: true, default: "" },
      instagramUrl: { type: String, trim: true, default: "" },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("SitePage", sitePageSchema);

