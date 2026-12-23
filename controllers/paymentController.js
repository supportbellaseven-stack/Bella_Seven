const crypto = require("crypto");
const razorpay = require("../utils/razorpay");

const { calculateOrderPricing, } = require("../services/pricingService");

const Order = require("../models/Order");
const Product = require("../models/Product");
const PaymentAttempt = require("../models/PaymentAttempt");
const { validateDeliveryDetails, } = require("../services/deliveryAddressService");

// =====================================
// RAZORPAY PAYMENT VERIFICATION HELPERS
// =====================================

function isValidPaymentSignature(
  orderId,
  paymentId,
  signature
) {
  if (
    typeof orderId !== "string" ||
    typeof paymentId !== "string" ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac(
      "sha256",
      process.env.RAZORPAY_KEY_SECRET
    )
    .update(`${orderId}|${paymentId}`)
    .digest();

  const receivedSignature = Buffer.from(
    signature,
    "hex"
  );

  return (
    expectedSignature.length === receivedSignature.length &&
    crypto.timingSafeEqual(
      expectedSignature,
      receivedSignature
    )
  );
}

async function verifyCapturedPayment(orderId, paymentId) {
  const [razorpayOrder, payment] = await Promise.all([
    razorpay.orders.fetch(orderId),
    razorpay.payments.fetch(paymentId),
  ]);

  if (
    payment.order_id !== orderId ||
    payment.status !== "captured" ||
    payment.currency !== "INR" ||
    Number(payment.amount) !== Number(razorpayOrder.amount) ||
    razorpayOrder.currency !== "INR"
  ) {
    throw new Error("Payment verification failed");
  }

  return { razorpayOrder, payment };
}

// =====================================
// CREATE RAZORPAY ORDER
// =====================================


exports.createOrder = async (req, res) => {
  try {
    const {
      items,
      couponCode = null,
      fullName,
      mobile,
      deliveryAddress,
    } = req.body;

    const userId = String(req.user.userId);

    // Validate and normalize customer delivery details.
    const validatedDetails = await validateDeliveryDetails({
      fullName,
      mobile,
      deliveryAddress,
    });

    // Calculate trusted pricing from MongoDB.
    const pricing = await calculateOrderPricing({
      items,
      couponCode,
      userId,
    });

    if (!pricing.items || pricing.items.length === 0 || pricing.totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid cart or payment amount.",
      });
    }

    const amountInPaise = Math.round(
      pricing.totalAmount * 100
    );

    if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount.",
      });
    }

    // Create Razorpay order.
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `BS_${crypto.randomUUID()}`,
    });

    // Save immutable customer, address and pricing snapshot.
    await PaymentAttempt.create({
      userId,
      razorpayOrderId: razorpayOrder.id,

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
      deliveryAddress: validatedDetails.deliveryAddress,

      status: "Created",
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    return res.status(200).json({
      success: true,
      order: razorpayOrder,

      // Only the public Key ID is sent to the frontend.
      key: process.env.RAZORPAY_KEY_ID,

      pricing: {
        subtotal: pricing.subtotal,
        discount: pricing.discount,
        gst: pricing.gst,
        totalAmount: pricing.totalAmount,
        coupon: pricing.coupon,
      },
    });

  } catch (err) {
    console.error("Razorpay Create Order Error:", err);

    const statusCode =
      err.statusCode && err.statusCode >= 400 && err.statusCode < 500
        ? err.statusCode
        : 500;

    return res.status(statusCode).json({
      success: false,
      message:
        statusCode === 500
          ? "Unable to create payment order. Please try again."
          : err.message,
    });
  }
};




// =============================
// VERIFY RAZORPAY PAYMENT
// =============================



exports.verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    const userId = String(req.user.userId);

    // Validate required payment details.
    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !razorpay_order_id.trim() ||
      !razorpay_payment_id.trim() ||
      !razorpay_signature.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details missing.",
      });
    }

    // Verify Razorpay signature.
    const signatureValid = isValidPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!signatureValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature.",
      });
    }

    // Find only this logged-in customer's payment attempt.
    const attempt = await PaymentAttempt.findOne({
      razorpayOrderId: razorpay_order_id,
      userId,
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Payment attempt not found.",
      });
    }

    // Handle already verified payments idempotently.
    if (
      attempt.status === "Paid" ||
      attempt.status === "Processed"
    ) {
      if (attempt.paymentId !== razorpay_payment_id) {
        return res.status(409).json({
          success: false,
          message: "A different payment is already recorded.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Payment already verified.",
        paymentId: razorpay_payment_id,
        razorpayOrderId: razorpay_order_id,
      });
    }

    if (attempt.status !== "Created") {
      return res.status(409).json({
        success: false,
        message: "This payment attempt cannot be verified.",
      });
    }

    // IMPORTANT:
    // Do not reject a captured payment only because expiresAt passed.
    // Verify the actual payment status directly with Razorpay.
    const { payment, razorpayOrder } = await verifyCapturedPayment(
      razorpay_order_id,
      razorpay_payment_id
    );

    // Match captured amount with the server-side pricing snapshot.
    const expectedAmount = Math.round(
      Number(attempt.totalAmount) * 100
    );

    if (
      !Number.isSafeInteger(expectedAmount) ||
      expectedAmount <= 0 ||
      Number(payment.amount) !== expectedAmount ||
      Number(razorpayOrder.amount) !== expectedAmount ||
      payment.currency !== "INR" ||
      razorpayOrder.currency !== "INR"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment amount mismatch.",
      });
    }

    // Atomically mark the attempt as Paid.
    const updatedAttempt = await PaymentAttempt.findOneAndUpdate(
      {
        _id: attempt._id,
        userId,
        status: "Created",
      },
      {
        $set: {
          paymentId: razorpay_payment_id,
          status: "Paid",
        },
      },
      {
        new: true,
      }
    );

    if (!updatedAttempt) {
      // Another request may have verified the same payment meanwhile.
      const latestAttempt = await PaymentAttempt.findOne({
        _id: attempt._id,
        userId,
      });

      if (
        latestAttempt &&
        (
          latestAttempt.status === "Paid" ||
          latestAttempt.status === "Processed"
        ) &&
        latestAttempt.paymentId === razorpay_payment_id
      ) {
        return res.status(200).json({
          success: true,
          message: "Payment already verified.",
          paymentId: razorpay_payment_id,
          razorpayOrderId: razorpay_order_id,
        });
      }

      return res.status(409).json({
        success: false,
        message: "Payment attempt changed. Please retry verification.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      paymentId: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id,
    });

  } catch (err) {
    console.error("PAYMENT VERIFY ERROR:", err);

    return res.status(503).json({
      success: false,
      message: "Payment verification is temporarily unavailable. Please retry.",
    });
  }
};



// =====================================
// CREATE ORDER AFTER VERIFIED PAYMENT
// =====================================



exports.createPaidOrder = async (req, res) => {
  let session;

  let razorpay_order_id;
  let razorpay_payment_id;
  let razorpay_signature;

  try {
    ({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body);

    const userId = String(req.user.userId);

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !razorpay_order_id.trim() ||
      !razorpay_payment_id.trim() ||
      !razorpay_signature.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details missing.",
      });
    }

    // Verify Razorpay signature again.
    const signatureValid = isValidPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!signatureValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature.",
      });
    }

    // Idempotency: never create another order for the same payment.
    const existingOrder = await Order.findOne({
      paymentId: razorpay_payment_id,
    });

    if (existingOrder) {
      if (String(existingOrder.userId) !== userId) {
        return res.status(403).json({
          success: false,
          message: "Payment ownership mismatch.",
        });
      }

      await PaymentAttempt.updateOne(
        {
          razorpayOrderId: razorpay_order_id,
          userId,
          paymentId: razorpay_payment_id,
        },
        {
          $set: {
            status: "Processed",
            orderId: existingOrder._id,
            processedAt: existingOrder.createdAt || new Date(),
            lastProcessingError: "",
          },
        }
      );

      return res.status(200).json({
        success: true,
        message: "Order already created.",
        orderId: existingOrder._id,
      });
    }

    // Find only this customer's verified payment attempt.
    const attempt = await PaymentAttempt.findOne({
      razorpayOrderId: razorpay_order_id,
      userId,
      paymentId: razorpay_payment_id,
      status: "Paid",
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Verified payment attempt not found.",
      });
    }

    // Ensure the immutable address snapshot exists.
    if (
      !attempt.fullName ||
      !attempt.mobile ||
      !attempt.deliveryAddress
    ) {
      return res.status(409).json({
        success: false,
        message: "Saved delivery details are unavailable. Please contact support.",
      });
    }

    // Independently verify actual captured payment with Razorpay.
    const { payment, razorpayOrder } =
      await verifyCapturedPayment(
        razorpay_order_id,
        razorpay_payment_id
      );

    const expectedAmount = Math.round(
      Number(attempt.totalAmount) * 100
    );

    if (
      !Number.isSafeInteger(expectedAmount) ||
      expectedAmount <= 0 ||
      Number(payment.amount) !== expectedAmount ||
      Number(razorpayOrder.amount) !== expectedAmount ||
      payment.currency !== "INR" ||
      razorpayOrder.currency !== "INR"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment amount mismatch.",
      });
    }

    const mongoose = require("mongoose");
    session = await mongoose.startSession();

    let createdOrder;

    // Atomic order + stock + coupon + attempt update.
    await session.withTransaction(async () => {
      // Recheck attempt inside transaction.
      const currentAttempt = await PaymentAttempt.findOne({
        _id: attempt._id,
        userId,
        paymentId: razorpay_payment_id,
        status: "Paid",
      }).session(session);

      if (!currentAttempt) {
        throw new Error(
          "Payment attempt already processed or unavailable."
        );
      }

      // Reduce stock using saved pricing snapshot.
      for (const item of currentAttempt.items) {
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
      if (currentAttempt.coupon) {
        const Coupon = require("../models/Coupon");

        const couponUpdate = await Coupon.updateOne(
          {
            code: currentAttempt.coupon,
            usedBy: { $ne: userId },
          },
          {
            $addToSet: { usedBy: userId },
          },
          { session }
        );

        if (couponUpdate.modifiedCount !== 1) {
          throw new Error("Coupon already used or unavailable.");
        }
      }

      // Build order entirely from server-side snapshots.
      const order = new Order({
        userId,

        items: currentAttempt.items.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          originalPrice: item.originalPrice,
          qty: item.qty,
          image: item.image,
          selectedColor: item.selectedColor || "",
        })),

        subtotal: currentAttempt.subtotal,
        discount: currentAttempt.discount,
        coupon: currentAttempt.coupon,
        gst: currentAttempt.gst,
        totalAmount: currentAttempt.totalAmount,

        fullName: currentAttempt.fullName,
        mobile: currentAttempt.mobile,

        // Preserve legacy address compatibility.
        address: currentAttempt.deliveryAddress.formattedAddress,

        // Immutable address captured before payment.
        deliveryAddress: currentAttempt.deliveryAddress,

        paymentMethod: "Razorpay",
        paymentStatus: "Paid",

        paymentId: razorpay_payment_id,
        razorpayOrderId: razorpay_order_id,
        razorpaySignature: razorpay_signature,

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

      // Mark payment attempt as processed in the same transaction.
      const attemptUpdate = await PaymentAttempt.updateOne(
        {
          _id: currentAttempt._id,
          userId,
          status: "Paid",
          paymentId: razorpay_payment_id,
        },
        {
          $set: {
            status: "Processed",
            orderId: order._id,
            processedAt: new Date(),
            lastProcessingError: "",
          },
          $inc: {
            processingAttempts: 1,
          },
          $currentDate: {
            lastProcessingAt: true,
          },
        },
        { session }
      );

      if (attemptUpdate.modifiedCount !== 1) {
        throw new Error("Unable to finalize payment attempt.");
      }

      createdOrder = order;
    });

    return res.status(201).json({
      success: true,
      message: "Paid order created successfully.",
      orderId: createdOrder._id,
    });

  } catch (err) {
    console.error("CREATE PAID ORDER ERROR:", err);



    // Handle a concurrent request that already created this payment's order.
    if (err.code === 11000) {
      try {
        const duplicateOrder = await Order.findOne({
          paymentId: razorpay_payment_id,
        });

        if (
          duplicateOrder &&
          String(duplicateOrder.userId) === String(req.user.userId)
        ) {
          await PaymentAttempt.updateOne(
            {
              razorpayOrderId: razorpay_order_id,
              userId: String(req.user.userId),
              paymentId: razorpay_payment_id,
            },
            {
              $set: {
                status: "Processed",
                orderId: duplicateOrder._id,
                processedAt: duplicateOrder.createdAt || new Date(),
                lastProcessingError: "",
              },
            }
          );

          return res.status(200).json({
            success: true,
            message: "Order already created.",
            orderId: duplicateOrder._id,
          });
        }
      } catch (duplicateRecoveryError) {
        console.error(
          "DUPLICATE ORDER RECOVERY ERROR:",
          duplicateRecoveryError
        );
      }
    }

    // 👇 Tumhara existing PAYMENT RECOVERY TRACKING code yahan rahega

    // Record failed processing for a verified payment.
    // Keep the attempt in "Paid" so it can be retried safely.
    if (
      typeof razorpay_order_id === "string" &&
      typeof razorpay_payment_id === "string"
    ) {
      try {
        await PaymentAttempt.updateOne(
          {
            razorpayOrderId: razorpay_order_id,
            userId: String(req.user.userId),
            paymentId: razorpay_payment_id,
            status: "Paid",
          },
          {
            $inc: {
              processingAttempts: 1,
            },
            $set: {
              lastProcessingAt: new Date(),
              lastProcessingError: String(err.message || "Unknown processing error").slice(0, 1000),
            },
          }
        );
      } catch (trackingError) {
        console.error(
          "PAYMENT RECOVERY TRACKING ERROR:",
          trackingError
        );
      }
    }

    const clientErrors = [
      "Payment attempt already processed or unavailable.",
      "Coupon already used or unavailable.",
      "Unable to finalize payment attempt.",
    ];

    const isClientError =
      clientErrors.includes(err.message) ||
      err.message.includes("no longer available");

    return res.status(isClientError ? 409 : 500).json({
      success: false,
      message: isClientError
        ? err.message
        : "Payment was verified, but order creation needs attention. Please do not pay again. Contact Bella Seven support.",
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

