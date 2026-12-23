const express = require("express");
const mongoose = require("mongoose");
const nodemailer = require("nodemailer");
const ContactMessage = require("../models/ContactMessage");
const SitePage = require("../models/SitePage");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

router.post("/", async (req, res) => {
  try {
    const name = cleanString(req.body.name);
    const email = cleanString(req.body.email).toLowerCase();
    const phone = cleanString(req.body.phone);
    const subject = cleanString(req.body.subject) || "General Inquiry";
    const message = cleanString(req.body.message);

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and message are required.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const saved = await ContactMessage.create({
      name,
      email,
      phone,
      subject,
      message,
    });

    // Best-effort email notification to store support inbox (Admin-configured or .env EMAIL_USER)
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        const contactPage = await SitePage.findOne({ slug: "contact" }).lean();
        const recipientEmail =
          (contactPage?.contactInfo?.email &&
            contactPage.contactInfo.email.trim()) ||
          process.env.EMAIL_USER;

        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        await transporter.sendMail({
          from: `"Bella Seven Website" <${process.env.EMAIL_USER}>`,
          to: recipientEmail,
          replyTo: email,
          subject: `[Contact Us] ${subject} - ${name}`,
          text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || "Not provided"}\nSubject: ${subject}\n\nMessage:\n${message}`,
        });
      } catch (mailErr) {
        console.error("Contact email notification warning:", mailErr.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: "Thank you! Your message has been received. Our team will reply soon.",
      id: saved._id,
    });
  } catch (err) {
    console.error("CONTACT SUBMIT ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to send your message right now. Please try again.",
    });
  }
});

// ADMIN: List customer contact messages
router.get("/admin/messages", adminAuth, async (req, res) => {
  try {
    const messages = await ContactMessage.find()
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ success: true, messages });
  } catch (err) {
    console.error("ADMIN GET CONTACT MESSAGES ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load messages.",
    });
  }
});

// ADMIN: Delete contact message
router.delete("/admin/messages/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID.",
      });
    }
    const deleted = await ContactMessage.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Message not found.",
      });
    }
    return res.json({ success: true, message: "Message deleted." });
  } catch (err) {
    console.error("ADMIN DELETE CONTACT MESSAGE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to delete message.",
    });
  }
});

module.exports = router;

