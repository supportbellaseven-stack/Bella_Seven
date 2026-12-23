const express = require("express");

const router = express.Router();

const Newsletter = require("../models/Newsletter");

const adminAuth = require("../middleware/adminAuth");

/* SUBSCRIBE */

router.post("/subscribe", async (req, res) => {
  try {
    const { email } = req.body;

    // EMPTY CHECK

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    // CHECK EXISTING EMAIL

    const existing = await Newsletter.findOne({ email });

    if (existing) {
      return res.json({
        success: false,
        message: "Email already subscribed ✨",
      });
    }

    // SAVE

    const subscriber = new Newsletter({ email });

    await subscriber.save();

    res.json({
      success: true,
      message: "Welcome to Bella Seven ✨",
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});

/* GET ALL SUBSCRIBERS */

router.get("/subscribers", adminAuth, async (req, res) => {
  try {
    const subscribers = await Newsletter.find()

      .sort({
        subscribedAt: -1,
      });

    res.json(subscribers);
  } catch (err) {
    console.log(err);

    res.status(500).json({
      message: "Server Error",
    });
  }
});

module.exports = router;
