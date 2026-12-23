const express = require("express");
const SitePage = require("../models/SitePage");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

const DEFAULT_PAGES = [
  {
    slug: "contact",
    eyebrow: "BELLA SEVEN CONCIERGE",
    title: "Contact Us",
    subtitle:
      "Have a question about an order, custom styling, or jewellery care? Our team in Jaipur is happy to assist you.",
    lastUpdated: "",
    sections: [],
    contactInfo: {
      email: "supportbellaseven@gmail.com",
      phone: "+91 9571779375",
      address: "Jaipur, Rajasthan, India",
      hours: "10:00 AM – 7:00 PM IST (Monday – Saturday)",
      whatsappNumber: "919571779375",
      instagramUrl: "https://instagram.com/bella_seven__",
    },
  },
  {
    slug: "shipping",
    eyebrow: "BELLA SEVEN POLICIES",
    title: "Shipping Policy",
    subtitle:
      "We deliver your Bella Seven jewellery across India with tamper-proof, gift-ready luxury packaging and reliable courier partners.",
    lastUpdated: "Last Updated: November 2026",
    sections: [
      {
        heading: "Order Processing & Dispatch",
        body: "Every piece is carefully quality-checked and packed before dispatch. Orders are typically processed and shipped within 1–2 business days (excluding Sundays and public holidays).",
        bullets: [],
      },
      {
        heading: "Delivery Timelines Across India",
        body: "Estimated delivery timeframes once dispatched:",
        bullets: [
          "Metro Cities: Usually delivered within 3–5 business days after dispatch.",
          "Rest of India & Remote Pin Codes: Usually delivered within 5–7 business days after dispatch.",
          "During festive sales or extreme weather conditions, deliveries may take an extra 1–2 business days.",
        ],
      },
      {
        heading: "Packaging & Safety",
        body: "All jewellery orders are shipped in cushioned, tamper-evident Bella Seven boxes so your pieces arrive safe, scratch-free, and ready to wear or gift.",
        bullets: [],
      },
      {
        heading: "Order Tracking & Support",
        body: "Once your order is shipped, tracking details are updated in your My Orders section. For delivery assistance, email supportbellaseven@gmail.com or call +91 9571779375.",
        bullets: [],
      },
    ],
  },
  {
    slug: "returns",
    eyebrow: "BELLA SEVEN POLICIES",
    title: "Returns & Exchange",
    subtitle:
      "Bella Seven is committed to delivering a trusted luxury jewellery experience. If something arrives damaged or incorrect, we make resolutions simple and transparent.",
    lastUpdated: "Last Updated: November 2026",
    sections: [
      {
        heading: "Return Eligibility",
        body: "Products are eligible for return or replacement within 7 days of delivery if you receive an item that is damaged in transit, defective, missing a component, or different from what you ordered.",
        bullets: [
          "Items must be unused, unworn, and in original condition.",
          "All original tags, boxes, and protective packaging must be intact.",
          "For transit-damage or missing-item claims, please share a continuous unboxing video showing the sealed parcel label clearly within 48 hours of delivery.",
        ],
      },
      {
        heading: "Exchange Policy",
        body: "Bella Seven offers size or design exchanges for eligible jewellery pieces (such as rings or bangles) based on stock availability. Reverse pickup availability depends on your pin code.",
        bullets: [],
      },
      {
        heading: "Non-Returnable Items",
        body: "For hygiene and craftsmanship reasons, customized or made-to-order jewellery, worn or altered products, and items returned without original packaging are not eligible for return or refund.",
        bullets: [],
      },
      {
        heading: "How to Request a Return or Exchange",
        body: "Email your Order ID, reason, and clear photos/unboxing video to supportbellaseven@gmail.com or reach out via WhatsApp at +91 9571779375.",
        bullets: [],
      },
      {
        heading: "Refund Timeline",
        body: "Once the returned product passes quality inspection, refunds are initiated within 5–7 business days to your original payment method.",
        bullets: [],
      },
    ],
  },
  {
    slug: "about",
    eyebrow: "THE BELLA SEVEN STORY",
    title: "About Bella Seven",
    subtitle:
      "Born in Jaipur — the heart of Indian heritage craftsmanship — Bella Seven brings together royal artistry and contemporary elegance for every celebration.",
    lastUpdated: "",
    sections: [
      {
        heading: "Our Story",
        body: "Bella Seven was founded with a simple vision: to make fine-looking, regal jewellery accessible without compromising on finish, comfort, or detail. From timeless bridal chokers and polki sets to everyday minimal rings and bracelets, each piece is curated to make you feel effortlessly radiant.",
        bullets: [],
      },
      {
        heading: "Craftsmanship & Quality",
        body: "Every Bella Seven creation goes through strict quality checks for stone setting, polish, clasp durability, and skin-friendly finishing before it reaches your doorstep.",
        bullets: [],
      },
      {
        heading: "Why Shop With Bella Seven",
        body: "Our promise to every customer:",
        bullets: [
          "Curated Designs: Handpicked bridal, festive, and modern silhouettes.",
          "Gift-Ready Luxury Packaging: Protective cushioned boxes crafted for safekeeping.",
          "Safe & Flexible Checkout: Verified online payments via Razorpay and Cash on Delivery options.",
          "Dedicated Customer Concierge: Responsive support from Jaipur across India.",
        ],
      },
    ],
  },
  {
    slug: "privacy-policy",
    eyebrow: "BELLA SEVEN POLICIES",
    title: "Privacy Policy",
    subtitle:
      "Bella Seven respects your privacy and is committed to protecting the personal information you share while shopping with us.",
    lastUpdated: "Last Updated: November 2026",
    sections: [
      {
        heading: "Information We Collect",
        body: "When you create an account, place an order, or submit an inquiry, we collect only essential details needed to serve you:",
        bullets: [
          "Name, email address, and mobile number",
          "Shipping address, city, state, and pin code",
          "Order history, invoice details, and support messages",
        ],
      },
      {
        heading: "How We Use Your Information",
        body: "Your information is used strictly to verify your account (OTP email verification), process and ship your orders, send order/tracking updates, and provide customer support. Newsletter updates are sent only if you choose to subscribe.",
        bullets: [],
      },
      {
        heading: "Secure Payments",
        body: "Online payments are processed securely through Razorpay using encrypted connections. Bella Seven does not store your debit/credit card numbers, CVV, or UPI PIN on our servers.",
        bullets: [],
      },
      {
        heading: "Data Protection & Confidentiality",
        body: "Your personal data is kept confidential and is never sold or rented to third parties. Information is shared only with trusted delivery and payment partners strictly to fulfill your orders.",
        bullets: [],
      },
      {
        heading: "Cookies & Browser Storage",
        body: "We use local browser storage and essential session data to keep your shopping cart, wishlist, and signed-in session working smoothly across pages.",
        bullets: [],
      },
      {
        heading: "Your Rights & Contact",
        body: "You can review or update your account details anytime in My Profile. For data correction or deletion requests, email supportbellaseven@gmail.com.",
        bullets: [],
      },
    ],
  },
  {
    slug: "terms",
    eyebrow: "BELLA SEVEN POLICIES",
    title: "Terms & Conditions",
    subtitle:
      "Please read these terms carefully before browsing or placing an order on Bella Seven Jewellery.",
    lastUpdated: "Last Updated: November 2026",
    sections: [
      {
        heading: "Use of Website & Account",
        body: "By accessing Bella Seven, you agree to use this website lawfully and provide accurate contact and shipping details. You are responsible for maintaining the confidentiality of your account password.",
        bullets: [],
      },
      {
        heading: "Product Information & Appearance",
        body: "We make every effort to display accurate product details, sizing, and photographs. Because of lighting and screen settings, slight color or finish variations may appear in handcrafted jewellery pieces.",
        bullets: [],
      },
      {
        heading: "Pricing, Coupons & Payments",
        body: "All prices are listed in Indian Rupees (INR). Bella Seven reserves the right to update prices, promotional coupons, or stock availability without prior notice. Orders are confirmed only after successful checkout verification.",
        bullets: [],
      },
      {
        heading: "Orders, Shipping & Returns",
        body: "Bella Seven may cancel an order if an item becomes out of stock, contains a pricing error, or fails address/payment verification (any prepaid amount is refunded in full). Delivery timelines and returns are governed by our Shipping Policy and Returns & Exchange Policy.",
        bullets: [],
      },
      {
        heading: "Intellectual Property",
        body: "All logos, product photographs, lookbooks, text, and brand designs on Bella Seven are the intellectual property of Bella Seven and may not be copied, reproduced, or used commercially without written permission.",
        bullets: [],
      },
      {
        heading: "Governing Law & Contact",
        body: "These terms are governed by the laws of India, with jurisdiction in Jaipur, Rajasthan. For questions regarding these terms, write to supportbellaseven@gmail.com.",
        bullets: [],
      },
    ],
  },
];

let seedPromise = null;

function ensureDefaultPages() {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        for (const page of DEFAULT_PAGES) {
          await SitePage.findOneAndUpdate(
            { slug: page.slug },
            { $setOnInsert: page },
            { upsert: true }
          );
        }
      } catch (err) {
        console.error("SitePage seed error:", err.message);
        seedPromise = null;
      }
    })();
  }
  return seedPromise;
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeSections(rawSections) {
  if (!Array.isArray(rawSections)) return [];
  return rawSections
    .map((sec) => {
      if (!sec || typeof sec !== "object") return null;
      const heading = cleanString(sec.heading);
      const body = cleanString(sec.body);
      let bullets = [];
      if (Array.isArray(sec.bullets)) {
        bullets = sec.bullets.map((b) => cleanString(b)).filter(Boolean);
      } else if (typeof sec.bullets === "string") {
        bullets = sec.bullets
          .split(/\r?\n/)
          .map((b) => b.trim())
          .filter(Boolean);
      }
      if (!heading && !body && bullets.length === 0) return null;
      return { heading, body, bullets };
    })
    .filter(Boolean);
}

// ADMIN: List all editable site pages
router.get("/admin/all", adminAuth, async (req, res) => {
  try {
    await ensureDefaultPages();

    const pages = await SitePage.find().lean();
    const order = DEFAULT_PAGES.map((p) => p.slug);
    pages.sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));

    return res.json({
      success: true,
      pages,
    });
  } catch (err) {
    console.error("ADMIN GET PAGES ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load site pages.",
    });
  }
});

// PUBLIC: Get single page content by slug
router.get("/:slug", async (req, res) => {
  try {
    await ensureDefaultPages();

    const slug = cleanString(req.params.slug).toLowerCase();
    const page = await SitePage.findOne({ slug }).lean();

    if (!page) {
      return res.status(404).json({
        success: false,
        message: "Page not found.",
      });
    }

    return res.json({
      success: true,
      page,
    });
  } catch (err) {
    console.error("GET PAGE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load page content.",
    });
  }
});

// ADMIN: Update page content by slug
router.put("/:slug", adminAuth, async (req, res) => {
  try {
    await ensureDefaultPages();

    const slug = cleanString(req.params.slug).toLowerCase();
    const page = await SitePage.findOne({ slug });

    if (!page) {
      return res.status(404).json({
        success: false,
        message: "Page not found.",
      });
    }

    if (req.body.title !== undefined) {
      const nextTitle = cleanString(req.body.title);
      if (!nextTitle) {
        return res.status(400).json({
          success: false,
          message: "Page title cannot be empty.",
        });
      }
      page.title = nextTitle;
    }

    if (req.body.eyebrow !== undefined) {
      page.eyebrow = cleanString(req.body.eyebrow);
    }

    if (req.body.subtitle !== undefined) {
      page.subtitle = cleanString(req.body.subtitle);
    }

    if (req.body.lastUpdated !== undefined) {
      page.lastUpdated = cleanString(req.body.lastUpdated);
    }

    if (req.body.sections !== undefined) {
      page.sections = normalizeSections(req.body.sections);
    }

    if (req.body.contactInfo && typeof req.body.contactInfo === "object") {
      const c = req.body.contactInfo;
      page.contactInfo = {
        email: cleanString(c.email),
        phone: cleanString(c.phone),
        address: cleanString(c.address),
        hours: cleanString(c.hours),
        whatsappNumber: cleanString(c.whatsappNumber),
        instagramUrl: cleanString(c.instagramUrl),
      };
    }

    await page.save();

    return res.json({
      success: true,
      message: "Page updated successfully!",
      page,
    });
  } catch (err) {
    console.error("UPDATE PAGE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update page.",
    });
  }
});

module.exports = router;

