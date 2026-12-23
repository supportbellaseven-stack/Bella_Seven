const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,

  email: String,

  password: String,

  otp: String,

  otpExpire: Date,

  emailVerified: {
    type: Boolean,
    default: false,
  },

  signupOtp: String,
  signupOtpExpire: Date,

  resetVerified: {
    type: Boolean,
    default: false,
  },

  phone: {
    type: String,
    trim: true,
    default: "",
  },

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

  address: {
    type: String,
    trim: true,
    default: "",
  },

  city: {
    type: String,
    trim: true,
    default: "",
  },

  pincode: {
    type: String,
    trim: true,
    default: "",
  },
});

module.exports = mongoose.model("User", userSchema);
