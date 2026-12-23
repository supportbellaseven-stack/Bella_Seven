const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },

  type: {
    type: String,
    enum: ["percent", "flat"],
    required: true,
  },

  value: { type: Number, required: true },

  expiry: Date,

  active: { type: Boolean, default: true },

  minOrder: { type: Number, default: 0 }, // minimum cart value
  usedBy: {
    type: [String],
    default: [],
  }, // userId list

  showOnHomepage: {
    type: Boolean,
    default: false,
  },
});

module.exports = mongoose.model("Coupon", couponSchema);
