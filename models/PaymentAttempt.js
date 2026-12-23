const mongoose = require("mongoose");

// =====================================
// DELIVERY ADDRESS SNAPSHOT
// =====================================

const deliveryAddressSchema = new mongoose.Schema(
  {
    houseNumber: {
      type: String,
      required: true,
      trim: true,
    },

    street: {
      type: String,
      required: true,
      trim: true,
    },

    landmark: {
      type: String,
      default: "",
      trim: true,
    },

    additionalInstructions: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    pincode: {
      type: String,
      required: true,
      match: /^[1-9][0-9]{5}$/,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    district: {
      type: String,
      required: true,
      trim: true,
    },

    state: {
      type: String,
      required: true,
      trim: true,
    },

    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90,
    },

    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180,
    },

    formattedAddress: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    _id: false,
  }
);

// =====================================
// PAYMENT ATTEMPT SCHEMA
// =====================================

const paymentAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },

    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
    },

    paymentId: {
      type: String,
      default: undefined,
    },

    // =================================
    // ORDER RECOVERY TRACKING
    // =================================

    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      default: undefined,
    },

    processingAttempts: {
      type: Number,
      default: 0,
    },

    lastProcessingAt: {
      type: Date,
      default: undefined,
    },

    lastProcessingError: {
      type: String,
      default: "",
      maxlength: 1000,
    },

    processedAt: {
      type: Date,
      default: undefined,
    },

    // =================================
    // PRODUCT SNAPSHOT
    // =================================

    items: [
      {
        productId: String,
        name: String,
        price: Number,
        originalPrice: Number,
        qty: Number,
        image: String,
        selectedColor: { type: String, trim: true, default: "" },
      },
    ],

    subtotal: Number,
    discount: Number,
    coupon: String,
    gst: Number,
    totalAmount: Number,

    // =================================
    // CUSTOMER SNAPSHOT
    // =================================

    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    mobile: {
      type: String,
      required: true,
      trim: true,
    },

    deliveryAddress: {
      type: deliveryAddressSchema,
      required: true,
    },

    // =================================
    // PAYMENT STATUS
    // =================================

    status: {
      type: String,
      enum: ["Created", "Paid", "Processed", "Failed"],
      default: "Created",
    },

    expiresAt: Date,
  },
  {
    timestamps: true,
  }
);



// =====================================
// DUPLICATE PAYMENT PROTECTION
// =====================================

paymentAttemptSchema.index(
  { paymentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      paymentId: {
        $type: "string",
        $gt: "",
      },
    },
  }
);

// =====================================
// PAYMENT RECOVERY SEARCH INDEX
// =====================================

paymentAttemptSchema.index({
  status: 1,
  updatedAt: 1,
});

// =====================================
// EXPORT MODEL
// =====================================

module.exports = mongoose.model(
  "PaymentAttempt",
  paymentAttemptSchema
);