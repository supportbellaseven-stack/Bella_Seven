const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");
const jwt = require("jsonwebtoken");
const userAuth = require("../middleware/userAuth");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function sendOTPEmail(toEmail, otp) {
  await transporter.sendMail({
    from: `"Bella Seven" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: "Bella Seven - Your OTP Verification Code",
    text: `Your Bella Seven verification OTP is ${otp}. This OTP is valid for 5 minutes.`,
  });
}



function normalizeMobile(raw) {
  if (typeof raw !== "string") return "";
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return digits;
}

// SIGNUP (Mobile Number)

router.post("/signup", async (req, res) => {

  console.log("🔥 SIGNUP ROUTE HIT");

  try {

    const { name, phone, email, password } = req.body;
    const cleanName = typeof name === "string" ? name.trim() : "";
    const normalizedPhone = normalizeMobile(phone || "");
    const cleanEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanName) {
      return res.json({
        success: false,
        message: "Please enter your full name",
      });
    }

    if (!/^\d{10}$/.test(normalizedPhone)) {
      return res.json({
        success: false,
        message: "Please enter a valid 10-digit mobile number",
      });
    }

    if (!emailRegex.test(cleanEmail)) {
      return res.json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    // Password validation
    if (!password || password.length < 6) {
      return res.json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const exist = await User.findOne({
      $or: [{ phone: normalizedPhone }, { email: cleanEmail }],
    });

    if (exist) {
      const samePhone = exist.phone === normalizedPhone;
      return res.json({
        success: false,
        message: samePhone
          ? "Mobile number is already registered. Please login."
          : "Email address is already registered. Please login.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name: cleanName,
      phone: normalizedPhone,
      email: cleanEmail,
      password: hashedPassword,
      emailVerified: true,
    });

    await user.save();

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        role: "customer",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    return res.json({
      success: true,
      message: "Account created successfully!",
      token,
      user: {
        _id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email || "",
      },
    });

  } catch (err) {

    console.error("SIGNUP ERROR:", err);

    return res.status(500).json({
      success: false,
      message: "Unable to complete signup. Please try again.",
    });

  }

});



// LOGIN (Mobile Number primary, email fallback for legacy accounts)

router.post("/login", async (req, res) => {
  try {
    const { phone, email, identifier, password } = req.body;
    const rawId = String(phone || identifier || email || "").trim();

    if (!rawId || !password) {
      return res.json({
        success: false,
        message: "Please enter mobile number and password",
      });
    }

    let user = null;
    if (rawId.includes("@")) {
      const lowerEmail = rawId.toLowerCase();
      user = await User.findOne({
        $or: [{ email: lowerEmail }, { email: rawId }],
      });
    } else {
      const normalizedPhone = normalizeMobile(rawId);
      if (!/^\d{10}$/.test(normalizedPhone)) {
        return res.json({
          success: false,
          message: "Please enter a valid 10-digit mobile number",
        });
      }
      user = await User.findOne({
        $or: [{ phone: normalizedPhone }, { phone: rawId }],
      });
    }

    if (!user) {
      return res.json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.json({
        success: false,
        message: "Invalid credentials",
      });
    }

    if (!user.phone && user.emailVerified !== true) {
      return res.json({
        success: false,
        message: "Please verify your email before login",
      });
    }

    // CUSTOMER JWT
    const token = jwt.sign(
      {
        userId: user._id.toString(),
        role: "customer",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    return res.json({
      success: true,
      message: "Login success",

      token: token,

      user: {
        name: user.name,
        email: user.email || "",
        phone: user.phone || "",
        _id: user._id,
      },
    });

  } catch (err) {
    console.error("LOGIN ERROR:", err);

    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});

// FORGOT PASSWORD
router.post("/forgot-password", async (req, res) => {
  try {
    const rawEmail = typeof req.body.email === "string" ? req.body.email.trim() : "";
    const email = rawEmail.toLowerCase();

    const user = await User.findOne({
      $or: [{ email }, { email: rawEmail }],
    });

    // Same response for unknown email
    if (!user) {
      return res.json({
        success: true,
        message: "If this email is registered, an OTP has been sent.",
      });
    }

    // Server-side OTP cooldown
    if (user.otpExpire) {

      const otpSentAt =
        user.otpExpire.getTime() - 5 * 60 * 1000;

      const secondsSinceLastSend =
        (Date.now() - otpSentAt) / 1000;

      if (secondsSinceLastSend < 30) {

        const remainingSeconds =
          Math.ceil(30 - secondsSinceLastSend);

        return res.json({
          success: false,
          message: `Please wait ${remainingSeconds} seconds before requesting a new OTP.`,
        });

      }
    }

    // 6 Digit OTP
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    user.otp = otp;
    user.otpExpire = Date.now() + 5 * 60 * 1000;
    user.resetVerified = false;

    await user.save();

    await sendOTPEmail(email, otp);

    res.json({
      success: true,
      message: "If this email is registered, an OTP has been sent.",
    });

  } catch (err) {

    console.log(err);

    res.json({
      success: false,
      message: "Server Error",
    });

  }
});

// VERIFY OTP
router.post("/verify-otp", async (req, res) => {
  try {

    const rawEmail = typeof req.body.email === "string" ? req.body.email.trim() : "";
    const email = rawEmail.toLowerCase();
    const { otp } = req.body;

    const user = await User.findOne({
      $or: [{ email }, { email: rawEmail }],
    });

    if (!user) {
      return res.json({
        success: false,
        message: "User not found",
      });
    }

    if (user.otp !== otp) {
      return res.json({
        success: false,
        message: "Invalid OTP",
      });
    }

    if (user.otpExpire < Date.now()) {
      return res.json({
        success: false,
        message: "OTP Expired",
      });
    }

    // OTP successfully verified
    user.resetVerified = true;

    await user.save();

    res.json({
      success: true,
      message: "OTP Verified",
    });

  } catch (err) {

    console.log(err);

    res.json({
      success: false,
      message: "Server Error",
    });

  }
});

// VERIFY SIGNUP OTP
router.post("/verify-signup-otp", async (req, res) => {

  try {

    const rawEmail = typeof req.body.email === "string" ? req.body.email.trim() : "";
    const email = rawEmail.toLowerCase();
    const { otp } = req.body;

    const user = await User.findOne({
      $or: [{ email }, { email: rawEmail }],
    });

    if (!user) {
      return res.json({
        success: false,
        message: "User not found",
      });
    }

    if (user.emailVerified === true) {
      return res.json({
        success: false,
        message: "Email already verified",
      });
    }

    if (user.signupOtp !== otp) {
      return res.json({
        success: false,
        message: "Invalid OTP",
      });
    }

    if (user.signupOtpExpire < Date.now()) {
      return res.json({
        success: false,
        message: "OTP Expired",
      });
    }

    // Email successfully verified
    user.emailVerified = true;

    // Clear signup OTP
    user.signupOtp = "";
    user.signupOtpExpire = null;

    await user.save();

    res.json({
      success: true,
      message: "Email Verified Successfully",
    });

  } catch (err) {

    console.log(err);

    res.json({
      success: false,
      message: "Server Error",
    });

  }

});

// RESEND SIGNUP OTP
router.post("/resend-signup-otp", async (req, res) => {

  try {

    const { email } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.json({
        success: false,
        message: "User not found",
      });
    }

    if (user.emailVerified === true) {
      return res.json({
        success: false,
        message: "Email already verified",
      });
    }

    // Server-side resend cooldown
    if (user.signupOtpExpire) {

      const otpSentAt =
        user.signupOtpExpire.getTime() - 5 * 60 * 1000;

      const secondsSinceLastSend =
        (Date.now() - otpSentAt) / 1000;

      if (secondsSinceLastSend < 30) {

        const remainingSeconds =
          Math.ceil(30 - secondsSinceLastSend);

        return res.json({
          success: false,
          message: `Please wait ${remainingSeconds} seconds before requesting a new OTP.`,
        });

      }
    }

    const signupOtp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    user.signupOtp = signupOtp;
    user.signupOtpExpire = Date.now() + 5 * 60 * 1000;

    await user.save();

    await sendOTPEmail(email, signupOtp);

    res.json({
      success: true,
      message: "New OTP sent to your email",
    });

  } catch (err) {

    console.log(err);

    res.json({
      success: false,
      message: "Server Error",
    });

  }

});

// RESET PASSWORD
router.post("/reset-password", async (req, res) => {

  try {

    const rawEmail = typeof req.body.email === "string" ? req.body.email.trim() : "";
    const email = rawEmail.toLowerCase();
    const { password } = req.body;

    // Password validation
    if (!password || password.length < 6) {
      return res.json({
        success: false,
        message: "Password must be at least 6 characters long"
      });
    }

    const user = await User.findOne({
      $or: [{ email }, { email: rawEmail }],
    });

    if (!user) {
      return res.json({
        success: false,
        message: "User not found"
      });
    }

    // OTP verification required
    if (user.resetVerified !== true) {
      return res.json({
        success: false,
        message: "OTP verification required"
      });
    }

    // Password Update
    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;

    // OTP Clear
    user.otp = "";
    user.otpExpire = null;
    user.resetVerified = false;

    await user.save();

    res.json({
      success: true,
      message: "Password Updated Successfully"
    });

  } catch (err) {

    console.log(err);

    res.json({
      success: false,
      message: "Server Error"
    });

  }

});

// GET USER PROFILE
router.get("/profile", userAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select(
      "name email phone houseNumber street landmark address city pincode emailVerified"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      user,
    });
  } catch (err) {
    console.error("GET PROFILE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load profile",
    });
  }
});

// UPDATE USER PROFILE
router.put("/profile", userAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const {
      name,
      phone,
      houseNumber,
      street,
      landmark,
      address,
      city,
      pincode,
      currentPassword,
      newPassword,
    } = req.body;

    if (name !== undefined) {
      const cleanName = typeof name === "string" ? name.trim() : "";
      if (!cleanName) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }
      user.name = cleanName;
    }

    if (phone !== undefined) {
      const cleanPhone = typeof phone === "string" ? phone.trim() : "";
      if (cleanPhone && !/^[0-9+\-\s]{7,15}$/.test(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid phone number",
        });
      }
      const normalized = normalizeMobile(cleanPhone) || cleanPhone;
      if (normalized) {
        const duplicate = await User.findOne({
          phone: normalized,
          _id: { $ne: user._id },
        });
        if (duplicate) {
          return res.status(400).json({
            success: false,
            message: "This mobile number is already linked to another account",
          });
        }
      }
      user.phone = normalized;
    }

    if (houseNumber !== undefined) {
      user.houseNumber = typeof houseNumber === "string" ? houseNumber.trim() : "";
    }

    if (street !== undefined) {
      user.street = typeof street === "string" ? street.trim() : "";
    }

    if (landmark !== undefined) {
      user.landmark = typeof landmark === "string" ? landmark.trim() : "";
    }

    if (address !== undefined) {
      user.address = typeof address === "string" ? address.trim() : "";
    }

    if (city !== undefined) {
      user.city = typeof city === "string" ? city.trim() : "";
    }

    if (pincode !== undefined) {
      const cleanPin = typeof pincode === "string" ? pincode.trim() : "";
      if (cleanPin && !/^[1-9][0-9]{5}$/.test(cleanPin)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid 6-digit Indian pincode",
        });
      }
      user.pincode = cleanPin;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Current password is required to set a new password",
        });
      }

      const matches = await bcrypt.compare(currentPassword, user.password);
      if (!matches) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect",
        });
      }

      if (typeof newPassword !== "string" || newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: "New password must be at least 8 characters long",
        });
      }

      user.password = await bcrypt.hash(newPassword, 10);
    }

    await user.save();

    return res.json({
      success: true,
      message: "Profile updated successfully!",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        houseNumber: user.houseNumber || "",
        street: user.street || "",
        landmark: user.landmark || "",
        address: user.address || "",
        city: user.city || "",
        pincode: user.pincode || "",
        emailVerified: user.emailVerified === true,
      },
    });
  } catch (err) {
    console.error("UPDATE PROFILE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update profile",
    });
  }
});

module.exports = router;
