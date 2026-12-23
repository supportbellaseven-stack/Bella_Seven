require("dotenv").config();
const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const rateLimit = require("express-rate-limit");

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5, // Maximum 5 attempts per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});

const app = express();

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// MongoDB Connection (uses MONGODB_URI or MONGO_URI from .env for Atlas, or falls back to local replica set)
const envMongoUri =
  (process.env.MONGODB_URI && process.env.MONGODB_URI.trim()) ||
  (process.env.MONGO_URI && process.env.MONGO_URI.trim());

const mongoUri =
  envMongoUri || "mongodb://127.0.0.1:27017/bellaSeven?replicaSet=rs0";

if (!envMongoUri) {
  console.warn(
    "MONGODB_URI / MONGO_URI is not set in .env; falling back to local MongoDB."
  );
}

function connectMongoWithRetry() {
  mongoose
    .connect(mongoUri, { dbName: "bellaSeven", family: 4 })
    .then(() => console.log("MongoDB Connected (Bella Seven DB)"))
    .catch((err) => {
      console.log("Mongo Error:", err.message || err);
      setTimeout(connectMongoWithRetry, 5000);
    });
}

connectMongoWithRetry();

// Admin login
app.post("/api/admin/login", adminLoginLimiter, (req, res) => {

  const { username, password } = req.body;

  if (
    username === process.env.ADMIN_USERNAME &&
    password === process.env.ADMIN_PASSWORD
  ) {

    const token = jwt.sign(
      {
        role: "admin",
        username: username,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "24h",
      }
    );

    return res.json({
      success: true,
      token: token,
    });

  }

  return res.json({
    success: false,
  });

});

app.get("/favicon.ico", (_req, res) => {
  res.sendFile(
    path.join(__dirname, "public/images/logo/bella logo ( social media ).png")
  );
});

const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET,
});

// Routes
const productRoutes = require("./routes/productRoutes");
const heroRoutes = require("./routes/heroRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const menuGroupRoutes = require("./routes/menuGroupRoutes");
const bannerRoutes = require("./routes/bannerRoutes");
const sizeGuideRoutes = require("./routes/sizeGuideRoutes");
const reelRoutes = require("./routes/reelRoutes");
const faqRoutes = require("./routes/faqRoutes");
const contactRoutes = require("./routes/contactRoutes");
const pageRoutes = require("./routes/pageRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const showcaseRoutes = require("./routes/showcaseRoutes");
const blogRoutes = require("./routes/blogRoutes");
const aiRoutes = require("./routes/aiRoutes");
const authRoutes = require("./routes/authRoutes");
const newsletterRoutes = require("./routes/newsletterRoutes");
const pincodeRoutes = require("./routes/pincodeRoutes");

app.use("/api/products", productRoutes);
app.use("/api/hero", heroRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/menu-groups", menuGroupRoutes);
app.use("/api/banners", bannerRoutes);
app.use("/api/size-guides", sizeGuideRoutes);
app.use("/api/reels", reelRoutes);
app.use("/api/faqs", faqRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/pages", pageRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/showcase", showcaseRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/pincode", pincodeRoutes);



// Home
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Order routes //
const orderRoutes = require("./routes/orderRoutes");
app.use("/api/orders", orderRoutes);

// Coupon routes  //
const couponRoutes = require("./routes/couponRoutes");
app.use("/api/coupon", couponRoutes);

// payment //

const paymentRoutes = require("./routes/paymentRoutes");
app.use("/api/payment", paymentRoutes);

// uploadRoutes  //
// const uploadRoutes = require("./routes/uploadRoutes");
// app.use("/api/products", uploadRoutes);

// adminDashboardRoutes
const adminDashboardRoutes = require("./routes/adminDashboardRoutes");
app.use("/api/admin/dashboard", adminDashboardRoutes);

app.use(express.static("public"));

// 🔥 LISTEN HAMESHA LAST ME
app.listen(3000, () => {
  console.log("Bella Seven server running on http://localhost:3000");
});
