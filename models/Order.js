const mongoose = require("mongoose");

// =====================================
// STRUCTURED DELIVERY ADDRESS
// =====================================

const deliveryAddressSchema = new mongoose.Schema(
  {
    houseNumber: {
      type: String,
      trim: true,
      default: "",
    },

    street: {
      type: String,
      trim: true,
      default: "",
    },

    landmark: {
      type: String,
      trim: true,
      default: "",
    },

    additionalInstructions: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },

    pincode: {
      type: String,
      trim: true,
      match: [/^[1-9][0-9]{5}$/, "Invalid Indian PIN code"],
    },

    city: {
      type: String,
      trim: true,
      default: "",
    },

    district: {
      type: String,
      trim: true,
      default: "",
    },

    state: {
      type: String,
      trim: true,
      default: "",
    },

    latitude: {
      type: Number,
      min: -90,
      max: 90,
    },

    longitude: {
      type: Number,
      min: -180,
      max: 180,
    },

    formattedAddress: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    _id: false,
  }
);

// =====================================
// ORDER SCHEMA
// =====================================

const orderSchema = new mongoose.Schema({
  userId: String,

  items: [
    {
      productId: String,
      name: String,

      // Actual selling price
      price: Number,

      // Original price before discount
      originalPrice: Number,

      qty: Number,
      image: String,
      selectedColor: { type: String, trim: true, default: "" },
    },
  ],

  subtotal: Number,
  discount: Number,
  coupon: String,

  fullName: {
    type: String,
    required: true,
  },

  mobile: {
    type: String,
    required: true,
  },

  // Legacy address field: retained for old orders
  // and existing admin/order-history compatibility.
  address: String,

  // New structured delivery address
  deliveryAddress: {
    type: deliveryAddressSchema,
    default: undefined,
  },

  totalAmount: Number,
  gst: Number,

  paymentMethod: {
    type: String,
    enum: ["COD", "Razorpay"],
    default: "COD",
  },

  paymentStatus: {
    type: String,
    enum: ["Pending", "Paid", "Failed"],
    default: "Pending",
  },

  paymentId: {
    type: String,
    default: "",
  },

  razorpayOrderId: {
    type: String,
    default: "",
  },

  razorpaySignature: {
    type: String,
    default: "",
  },

  status: {
    type: String,
    enum: [
      "Placed",
      "Confirmed",
      "Packed",
      "Shipped",
      "Out For Delivery",
      "Delivered",
      "Cancelled",
    ],
    default: "Placed",
  },

  statusHistory: [
    {
      status: {
        type: String,
        enum: [
          "Placed",
          "Confirmed",
          "Packed",
          "Shipped",
          "Out For Delivery",
          "Delivered",
          "Cancelled",
        ],
      },

      updatedAt: {
        type: Date,
        default: Date.now,
      },

      updatedBy: {
        type: String,
        default: "System",
      },
    },
  ],

  estimatedDelivery: {
    start: Date,
    end: Date,
  },

  courier: {
    type: String,
    default: "",
  },

  trackingNumber: {
    type: String,
    default: "",
  },

  returnRequest: {
    status: {
      type: String,
      enum: ["None", "Requested", "Approved", "Picked Up", "Refunded", "Rejected"],
      default: "None",
    },
    type: {
      type: String,
      enum: ["Return", "Exchange"],
      default: "Return",
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    details: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    requestedAt: Date,
    updatedAt: Date,
    adminNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// =====================================
// RAZORPAY DUPLICATE PAYMENT PROTECTION
// =====================================

orderSchema.index(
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

module.exports = mongoose.model("Order", orderSchema);