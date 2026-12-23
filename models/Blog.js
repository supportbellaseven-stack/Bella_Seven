const mongoose = require("mongoose");

const blogSectionSchema = new mongoose.Schema(
  {
    heading: { type: String, trim: true, default: "" },
    body: { type: String, trim: true, default: "" },
    image: { type: String, trim: true, default: "" },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    ctaLabel: { type: String, trim: true, default: "Shop Now" },
  },
  { _id: false }
);

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, trim: true, index: true },
    category: { type: String, trim: true, default: "Jewellery Journal" },
    author: { type: String, trim: true, default: "Bella Seven" },
    coverImage: { type: String, required: true, trim: true },
    intro: { type: String, trim: true, default: "" },
    sectionHeading: { type: String, trim: true, default: "" },
    tags: { type: [String], default: [] },
    sections: { type: [blogSectionSchema], default: [] },
    published: { type: Boolean, default: true },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Blog", blogSchema);

