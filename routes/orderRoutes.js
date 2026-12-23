const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Order = require("../models/Order");
const Product = require("../models/Product");
const QRCode = require("qrcode");
const adminAuth = require("../middleware/adminAuth");
const userAuth = require("../middleware/userAuth");
const { calculateOrderPricing } = require("../services/pricingService");
const { validateDeliveryDetails, } = require("../services/deliveryAddressService");

// ADMIN - GET ALL ORDERS
router.get("/", adminAuth, async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.json(orders);
});


// ✅ GET SINGLE ORDER (REORDER KE LIYE) — 👈 SABSE UPAR

router.get("/single/:id", userAuth, async (req, res) => {
  try {
    console.log("=================================");
    console.log("🔎 SINGLE ORDER REQUEST");
    console.log("Requested ID:", req.params.id);
    console.log("Mongo DB:", mongoose.connection.name);
    console.log("Mongo Collection:", Order.collection.name);

    const order = await Order.findById(req.params.id);

    console.log("Found Order:", order ? order._id : null);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
        requestedId: req.params.id,
        database: mongoose.connection.name,
        collection: Order.collection.name,
      });
    }

    // Customer can only view their own order
    if (String(order.userId) !== String(req.user.userId)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    res.json(order);
  } catch (err) {
    console.error("SINGLE ORDER ERROR:", err);

    res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
});

// ✅ ADMIN - GET ALL ORDERS
router.get("/admin/all", adminAuth, async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.json(orders);
});

// GET USER ORDERS
router.get("/:userId", userAuth, async (req, res) => {
  try {
    // User can only access their own orders
    if (req.params.userId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const orders = await Order.find({
      userId: req.user.userId,
    }).sort({
      createdAt: -1,
    });

    res.json(orders);

  } catch (err) {
    console.error("GET USER ORDERS ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});


// =====================================
// PLACE COD ORDER — VERIFIED ADDRESS + TRANSACTION
// =====================================

router.post("/place", userAuth, async (req, res) => {
  let session;

  try {
    const {
      items,
      fullName,
      mobile,
      deliveryAddress,
      couponCode = null,
      paymentMethod = "COD",
    } = req.body;

    const userId = String(req.user.userId);

    if (paymentMethod !== "COD") {
      return res.status(400).json({
        success: false,
        message: "Use the verified payment flow for online payments.",
      });
    }

    // Validate customer and delivery details on the server.
    const validatedDetails = await validateDeliveryDetails({
      fullName,
      mobile,
      deliveryAddress,
    });

    // Start transaction only after address validation succeeds.
    session = await mongoose.startSession();

    let createdOrder;

    await session.withTransaction(async () => {
      // Calculate trusted prices from MongoDB.
      const pricing = await calculateOrderPricing({
        items,
        couponCode,
        userId,
        session,
      });

      if (!pricing.items || pricing.items.length === 0) {
        throw new Error("Cart is empty");
      }

      // Reduce stock only when sufficient stock exists.
      for (const item of pricing.items) {
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            stock: { $gte: item.qty },
          },
          {
            $inc: { stock: -item.qty },
          },
          {
            new: true,
            session,
          }
        );

        if (!updatedProduct) {
          throw new Error(
            `${item.name} is no longer available in the requested quantity.`
          );
        }
      }

      // Mark coupon as used inside the same transaction.
      if (pricing.coupon) {
        const Coupon = require("../models/Coupon");

        const couponUpdate = await Coupon.updateOne(
          {
            code: pricing.coupon,
            active: true,
            usedBy: { $ne: userId },
          },
          {
            $addToSet: { usedBy: userId },
          },
          { session }
        );

        if (couponUpdate.modifiedCount !== 1) {
          throw new Error("Coupon already used or unavailable");
        }
      }

      // Create order using server-validated address and pricing.
      const order = new Order({
        userId,

        items: pricing.items.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          originalPrice: item.originalPrice,
          qty: item.qty,
          image: item.image,
          selectedColor: item.selectedColor || "",
        })),

        subtotal: pricing.subtotal,
        discount: pricing.discount,
        coupon: pricing.coupon,
        gst: pricing.gst,
        totalAmount: pricing.totalAmount,

        fullName: validatedDetails.fullName,
        mobile: validatedDetails.mobile,

        // Legacy field for existing admin/order-history compatibility.
        address: validatedDetails.address,

        // New structured delivery address.
        deliveryAddress: validatedDetails.deliveryAddress,

        paymentMethod: "COD",
        paymentStatus: "Pending",
        status: "Placed",

        estimatedDelivery: {
          start: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
          end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },

        statusHistory: [
          {
            status: "Placed",
            updatedBy: "System",
            updatedAt: new Date(),
          },
        ],
      });

      await order.save({ session });

      createdOrder = order;
    });

    return res.status(201).json({
      success: true,
      message: "COD order placed successfully",
      orderId: createdOrder._id,
      subtotal: createdOrder.subtotal,
      discount: createdOrder.discount,
      coupon: createdOrder.coupon,
      gst: createdOrder.gst,
      totalAmount: createdOrder.totalAmount,
    });

  } catch (err) {
    console.error("PLACE COD ORDER ERROR:", err);

    const clientErrors = [
      "Cart is empty",
      "Invalid cart item",
      "Product not found",
      "Invalid coupon",
      "Coupon expired",
      "Coupon already used",
      "Coupon already used or unavailable",
    ];

    const isClientError =
      err.statusCode >= 400 && err.statusCode < 500 ||
      clientErrors.includes(err.message) ||
      err.message.includes("out of stock") ||
      err.message.includes("no longer available") ||
      err.message.includes("Minimum order") ||
      err.message.includes("Invalid price") ||
      err.message.includes("Invalid discounted price");

    return res.status(
      isClientError ? (err.statusCode || 400) : 500
    ).json({
      success: false,
      message: isClientError
        ? err.message
        : "Unable to place order. Please try again.",
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});




// ✅ ADMIN - UPDATE ORDER STATUS

router.put("/admin/update-status/:id", adminAuth, async (req, res) => {
  try {
    const {
      status,
      courier,
      trackingNumber,
    } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required",
      });
    }

    const allowedStatuses = [
      "Placed",
      "Confirmed",
      "Packed",
      "Shipped",
      "Out For Delivery",
      "Delivered",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }



    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Same status dobara update mat karo
    const statusChanged =
      order.status !== status;

    const courierChanged =
      courier !== undefined &&
      order.courier !== courier.trim();

    const trackingChanged =
      trackingNumber !== undefined &&
      order.trackingNumber !==
      trackingNumber.trim();

    if (
      !statusChanged &&
      !courierChanged &&
      !trackingChanged
    ) {
      return res.json({
        success: true,
        message: "No changes detected",
        order,
      });
    }

    // Current Status Update
    order.status = status;

    // =====================================
    // COURIER & TRACKING UPDATE
    // =====================================

    if (courier !== undefined) {
      order.courier = courier.trim();
    }

    if (trackingNumber !== undefined) {
      order.trackingNumber =
        trackingNumber.trim();
    }

    // Safety Check: ensure statusHistory array exists
    if (!Array.isArray(order.statusHistory)) {
      order.statusHistory = [];
    }

    // History Save
    if (statusChanged) {
      order.statusHistory.push({
        status,
        updatedBy: "Admin",
        updatedAt: new Date(),
      });
    }

    await order.save();

    res.json({
      success: true,
      message: "Status updated successfully",
      order,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// DELETE ORDER (ADMIN)
router.delete("/admin/delete/:id", adminAuth, async (req, res) => {
  await Order.findByIdAndDelete(req.params.id);
  res.json({ message: "Order deleted" });
});

// CUSTOMER - SUBMIT RETURN / EXCHANGE REQUEST (ONLY AFTER DELIVERED)
router.post("/:id/return-request", userAuth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (String(order.userId) !== String(req.user.userId)) {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    if (order.status !== "Delivered") {
      return res.status(400).json({
        success: false,
        message: "Return request is only available after the product is delivered.",
      });
    }

    const existingStatus = order.returnRequest?.status || "None";
    if (existingStatus !== "None") {
      return res.status(400).json({
        success: false,
        message: `A return request (${existingStatus}) already exists for this order.`,
      });
    }

    const rawType = typeof req.body.type === "string" ? req.body.type.trim() : "Return";
    const type = rawType === "Exchange" ? "Exchange" : "Return";
    const reason = typeof req.body.reason === "string" ? req.body.reason.trim() : "";
    const details = typeof req.body.details === "string" ? req.body.details.trim() : "";

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: "Please select a reason for your return request.",
      });
    }

    const now = new Date();
    order.returnRequest = {
      status: "Requested",
      type,
      reason: reason.slice(0, 300),
      details: details.slice(0, 1000),
      requestedAt: now,
      updatedAt: now,
      adminNote: "",
    };

    await order.save();

    return res.json({
      success: true,
      message: "Return request submitted successfully!",
      order,
    });
  } catch (err) {
    console.error("RETURN REQUEST ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to submit return request right now.",
    });
  }
});

// ADMIN - UPDATE RETURN REQUEST STATUS
router.put("/admin/return-status/:id", adminAuth, async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    const allowedReturnStatuses = [
      "Requested",
      "Approved",
      "Picked Up",
      "Refunded",
      "Rejected",
    ];

    if (!allowedReturnStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid return status.",
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (!order.returnRequest || order.returnRequest.status === "None") {
      return res.status(400).json({
        success: false,
        message: "No return request exists for this order.",
      });
    }

    order.returnRequest.status = status;
    order.returnRequest.updatedAt = new Date();
    if (adminNote !== undefined) {
      order.returnRequest.adminNote =
        typeof adminNote === "string" ? adminNote.trim().slice(0, 500) : "";
    }

    await order.save();

    return res.json({
      success: true,
      message: "Return request status updated.",
      order,
    });
  } catch (err) {
    console.error("ADMIN RETURN STATUS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update return status.",
    });
  }
});


// ===========================
// GENERATE QR CODE
// ===========================

router.get("/qrcode/:id", userAuth, async (req, res) => {

  try {

    const order = await Order.findById(req.params.id);

    if (!order) {

      return res.status(404).json({
        message: "Order not found"
      });

    }

    // Customer can only generate QR for their own order
    if (String(order.userId) !== String(req.user.userId)) {

      return res.status(403).json({
        success: false,
        message: "Access denied"
      });

    }

    const qrData = JSON.stringify({

      orderId: order._id,

      customer: order.fullName,

      amount: order.totalAmount,

      status: order.status,

      payment: order.paymentStatus

    });

    const qrImage = await QRCode.toDataURL(qrData);

    res.json({

      success: true,

      qrImage

    });

  } catch (err) {

    res.status(500).json({

      success: false,

      message: err.message

    });

  }

});

module.exports = router;
