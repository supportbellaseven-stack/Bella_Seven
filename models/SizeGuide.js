const mongoose = require("mongoose");

const sizeGuideSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    steps: {
      type: [String],
      default: [],
    },

    image: {
      type: String,
      required: true,
      trim: true,
    },

    buttonText: {
      type: String,
      trim: true,
      default: "View Guide",
    },

    buttonLink: {
      type: String,
      trim: true,
      default: "",
    },

    displayOrder: {
      type: Number,
      default: 0,
    },

    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("SizeGuide", sizeGuideSchema);

