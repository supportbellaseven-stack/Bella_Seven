const express = require("express");
const router = express.Router();

const { lookupPincode } = require("../services/pincodeService");

console.log("🔥 PINCODE ROUTES LOADED");

router.get("/test", (req, res) => {
  console.log("🔥 PIN TEST ROUTE HIT");
  res.json({ success: true, message: "Pincode router working" });
});

router.get("/:pincode", async (req, res) => {
  console.log("🔥 PIN REQUEST RECEIVED:", req.params.pincode);
  try {
    const data = await lookupPincode(req.params.pincode);

    return res.status(200).json({
      success: true,
      message: "PIN code details fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("PIN lookup error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to verify PIN code right now.",
    });
  }
});

module.exports = router;