const mongoose = require("mongoose");

const heroConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "main",
      unique: true,
    },
    leftVideoUrl: {
      type: String,
      trim: true,
      default: "/images/video/hero-video1.mp4",
    },
    rightMode: {
      type: String,
      enum: ["text", "image"],
      default: "text",
    },
    rightImageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    rightImageLink: {
      type: String,
      trim: true,
      default: "",
    },
    rightHeading: {
      type: String,
      trim: true,
      default: "Timeless Elegance",
    },
    rightSubtitle: {
      type: String,
      trim: true,
      default: "Discover Jewellery that Defines You",
    },
    rightButtonText: {
      type: String,
      trim: true,
      default: "Shop Now",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HeroConfig", heroConfigSchema);

