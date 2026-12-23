const express = require("express");
const router = express.Router();

const userAuth = require("../middleware/userAuth");

const {
  createOrder,
  verifyPayment,
  createPaidOrder,
} = require("../controllers/paymentController");

// Create Razorpay Order
router.post("/create-order", userAuth, createOrder);

// Verify Payment
router.post("/verify", userAuth, verifyPayment);

// Create Paid Order After Verified Payment
router.post("/create-paid-order", userAuth, createPaidOrder);

module.exports = router;