const mongoose = require("mongoose");

const reelMediaSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["image", "video"],
      default: "image",
    },
  },
  { _id: false }
);

const reelSchema = new mongoose.Schema(
  {
    eyebrow: {
      type: String,
      trim: true,
      default: "SPOTTED ON",
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    instagramUrl: {
      type: String,
      trim: true,
      default: "",
    },

    media: {
      type: [reelMediaSchema],
      default: [],
    },

    productIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],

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

module.exports = mongoose.model("Reel", reelSchema);

