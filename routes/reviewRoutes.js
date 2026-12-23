const express = require("express");
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Order = require("../models/Order");
const User = require("../models/User");
const adminAuth = require("../middleware/adminAuth");
const userAuth = require("../middleware/userAuth");

const router = express.Router();

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function buildReviewSummary(reviews) {
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;

  reviews.forEach((r) => {
    const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5)));
    breakdown[star] += 1;
    sum += star;
  });

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0 ? Number((sum / totalReviews).toFixed(2)) : 0;

  return {
    averageRating,
    totalReviews,
    breakdown,
  };
}

// PUBLIC: Get approved reviews + summary for a product
router.get("/product/:productId", async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const reviews = await Review.find({
      productId,
      approved: true,
    })
      .sort({ createdAt: -1 })
      .lean();

    const summary = buildReviewSummary(reviews);

    return res.json({
      success: true,
      reviews,
      summary,
    });
  } catch (err) {
    console.error("GET PRODUCT REVIEWS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load product reviews.",
    });
  }
});

// CUSTOMER: Check if logged-in customer can review this product (Delivered order required)
router.get("/eligibility/:productId", userAuth, async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const userId = String(req.user.userId);

    const [deliveredOrder, existingReview] = await Promise.all([
      Order.findOne({
        userId,
        status: "Delivered",
        "items.productId": String(productId),
      }).lean(),
      Review.findOne({
        productId,
        userId,
      }).lean(),
    ]);

    if (!deliveredOrder) {
      return res.json({
        success: true,
        canReview: false,
        delivered: false,
        alreadyReviewed: false,
        reason:
          "Only customers who have purchased and received (Delivered) this jewellery can submit a review.",
      });
    }

    if (existingReview) {
      return res.json({
        success: true,
        canReview: false,
        delivered: true,
        alreadyReviewed: true,
        reason: "You have already submitted a review for this product.",
      });
    }

    return res.json({
      success: true,
      canReview: true,
      delivered: true,
      alreadyReviewed: false,
      reason: "",
    });
  } catch (err) {
    console.error("REVIEW ELIGIBILITY ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to check review eligibility.",
    });
  }
});

// CUSTOMER: Submit review (only after order is Delivered)
router.post("/product/:productId", userAuth, async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const userId = String(req.user.userId);

    const deliveredOrder = await Order.findOne({
      userId,
      status: "Delivered",
      "items.productId": String(productId),
    }).lean();

    if (!deliveredOrder) {
      return res.status(403).json({
        success: false,
        message:
          "You can submit a review only after your order is delivered.",
      });
    }

    const alreadyReviewed = await Review.findOne({
      productId,
      userId,
    }).lean();

    if (alreadyReviewed) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this product.",
      });
    }

    const rating = Number(req.body.rating);
    const title = cleanString(req.body.title);
    const comment = cleanString(req.body.comment);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5 stars.",
      });
    }

    if (!comment) {
      return res.status(400).json({
        success: false,
        message: "Please write your review comment.",
      });
    }

    const user = await User.findById(userId).select("name").lean();
    const reviewerName =
      cleanString(req.body.reviewerName) || user?.name || "Verified Buyer";

    const review = await Review.create({
      productId,
      userId,
      reviewerName,
      rating,
      title,
      comment,
      verifiedPurchase: true,
      approved: true,
      source: "customer",
    });

    return res.status(201).json({
      success: true,
      message: "Thank you! Your review has been published.",
      review,
    });
  } catch (err) {
    console.error("SUBMIT REVIEW ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to submit review.",
    });
  }
});

// ADMIN: List all reviews
router.get("/admin/all", adminAuth, async (req, res) => {
  try {
    const filter = {};
    if (req.query.productId && mongoose.isValidObjectId(req.query.productId)) {
      filter.productId = req.query.productId;
    }

    const reviews = await Review.find(filter)
      .sort({ createdAt: -1 })
      .populate("productId", "_id name images category")
      .lean();

    return res.json({
      success: true,
      reviews,
    });
  } catch (err) {
    console.error("ADMIN GET REVIEWS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load reviews.",
    });
  }
});

// ADMIN: Create custom / curated review for any product
router.post("/admin/add", adminAuth, async (req, res) => {
  try {
    const productId = cleanString(req.body.productId);
    const reviewerName = cleanString(req.body.reviewerName);
    const rating = Number(req.body.rating);
    const title = cleanString(req.body.title);
    const comment = cleanString(req.body.comment);
    const verifiedPurchase = req.body.verifiedPurchase !== false;
    const approved = req.body.approved !== false;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid product.",
      });
    }

    if (!reviewerName) {
      return res.status(400).json({
        success: false,
        message: "Reviewer name is required.",
      });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be 1 to 5.",
      });
    }

    if (!comment) {
      return res.status(400).json({
        success: false,
        message: "Review comment is required.",
      });
    }

    const review = await Review.create({
      productId,
      userId: "",
      reviewerName,
      rating,
      title,
      comment,
      verifiedPurchase,
      approved,
      source: "admin",
    });

    return res.status(201).json({
      success: true,
      message: "Review added successfully!",
      review,
    });
  } catch (err) {
    console.error("ADMIN ADD REVIEW ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to add review.",
    });
  }
});

// ADMIN: Update review (approve/hide, edit text/rating)
router.put("/admin/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    if (req.body.reviewerName !== undefined) {
      const nextName = cleanString(req.body.reviewerName);
      if (!nextName) {
        return res.status(400).json({
          success: false,
          message: "Reviewer name cannot be empty.",
        });
      }
      review.reviewerName = nextName;
    }

    if (req.body.rating !== undefined) {
      const nextRating = Number(req.body.rating);
      if (!Number.isInteger(nextRating) || nextRating < 1 || nextRating > 5) {
        return res.status(400).json({
          success: false,
          message: "Rating must be between 1 and 5.",
        });
      }
      review.rating = nextRating;
    }

    if (req.body.title !== undefined) {
      review.title = cleanString(req.body.title);
    }

    if (req.body.comment !== undefined) {
      const nextComment = cleanString(req.body.comment);
      if (!nextComment) {
        return res.status(400).json({
          success: false,
          message: "Comment cannot be empty.",
        });
      }
      review.comment = nextComment;
    }

    if (typeof req.body.verifiedPurchase === "boolean") {
      review.verifiedPurchase = req.body.verifiedPurchase;
    }

    if (typeof req.body.approved === "boolean") {
      review.approved = req.body.approved;
    }

    await review.save();

    return res.json({
      success: true,
      message: "Review updated successfully!",
      review,
    });
  } catch (err) {
    console.error("ADMIN UPDATE REVIEW ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update review.",
    });
  }
});

// ADMIN: Delete review
router.delete("/admin/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    const deleted = await Review.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    return res.json({
      success: true,
      message: "Review deleted successfully!",
    });
  } catch (err) {
    console.error("ADMIN DELETE REVIEW ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to delete review.",
    });
  }
});

module.exports = router;

