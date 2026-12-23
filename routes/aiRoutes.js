const express = require("express");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Coupon = require("../models/Coupon");
const Faq = require("../models/Faq");
const Blog = require("../models/Blog");

const router = express.Router();

const STOP_WORDS = new Set([
  "the", "is", "are", "for", "and", "with", "under", "below", "above", "show",
  "me", "find", "give", "want", "need", "some", "best", "good", "nice", "please",
  "can", "you", "your", "have", "any", "what", "how", "about", "bella", "seven",
  "jewellery", "jewelry", "hai", "hain", "ko", "ka", "ki", "ke", "se", "dikhao",
  "chahiye", "batao", "karo", "kro", "suggest", "suggestion", "suggestions",
  "bhai", "yaar", "pls", "help", "option", "options", "price", "rs", "inr", "rupees",
]);

const TOKEN_SYNONYMS = {
  earing: "earring",
  earings: "earring",
  earrings: "earring",
  jhumka: "earring",
  jhumkas: "earring",
  jhumke: "earring",
  studs: "earring",
  rings: "ring",
  necklaces: "necklace",
  necklase: "necklace",
  neklace: "necklace",
  neckles: "necklace",
  neckless: "necklace",
  choker: "necklace",
  bangles: "bangle",
  kangan: "bangle",
  bracelets: "bracelet",
  braclet: "bracelet",
  pendants: "pendant",
};

const FUZZY_JEWELLERY_TERMS = [
  "earring",
  "necklace",
  "bangle",
  "bracelet",
  "pendant",
  "choker",
  "anklet",
  "bridal",
  "mangalsutra",
];

function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function fuzzyNormalizeWord(word) {
  if (TOKEN_SYNONYMS[word]) return TOKEN_SYNONYMS[word];
  const base = word.length > 4 && word.endsWith("s") ? word.slice(0, -1) : word;
  if (TOKEN_SYNONYMS[base]) return TOKEN_SYNONYMS[base];

  if (base.length >= 5) {
    let bestTerm = null;
    let bestDist = 3;
    for (const term of FUZZY_JEWELLERY_TERMS) {
      if (Math.abs(base.length - term.length) > 2) continue;
      const dist = editDistance(base, term);
      const maxAllowed = term.length >= 7 ? 2 : 1;
      if (dist <= maxAllowed && dist < bestDist) {
        bestDist = dist;
        bestTerm = term;
      }
    }
    if (bestTerm) return bestTerm;
  }

  return base;
}

function isCleanFaq(faq) {
  const answer = String(faq?.answer || "");
  if (!answer.trim()) return false;
  return !/(http:\/\/localhost|syntaxerror:|unexpected token|\bat\s+vm\d+|\.html:\d+)/i.test(answer);
}

function detectRequestedJewelleryType(query, categories = []) {
  const lower = query.toLowerCase();
  const normTokens = extractTokens(query);
  const normSet = new Set(normTokens);

  if (normSet.has("earring") || /\b(earr?ings?|jhumk[ae]s?|studs?|bali)\b/.test(lower)) return "Earrings";
  if (normSet.has("ring") || /\b(rings?)\b/.test(lower)) return "Rings";
  if (normSet.has("necklace") || normSet.has("choker") || normSet.has("pendant") || /\b(neckla[cs]es?|neklaces?|neckless|chokers?|haar|chains?|pendants?)\b/.test(lower)) return "Necklaces";
  if (normSet.has("bangle") || normSet.has("bracelet") || /\b(bangles?|bracelets?|kadas?|kangan)\b/.test(lower)) return "Bangles & Bracelets";
  if (normSet.has("anklet") || normSet.has("mangalsutra") || normSet.has("bridal")) return "Jewellery";

  for (const cat of categories) {
    const catName = String(cat?.name || "").trim();
    if (!catName) continue;
    const catNorm = fuzzyNormalizeWord(catName.toLowerCase());
    if (normSet.has(catNorm) || normTokens.some((t) => catName.toLowerCase().includes(t))) {
      return catName;
    }
  }

  if (/\b(bridal|wedding|partywear|party\s*wear|jewellery|jewelry)\b/.test(lower)) return "Jewellery";
  return "";
}

function getSellingPrice(product) {
  const original = Number(product.price || 0);
  const discount = Number(product.discountPrice);
  if (
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice !== "" &&
    Number.isFinite(discount) &&
    discount > 0 &&
    discount < original
  ) {
    return discount;
  }
  return original;
}

function serializeProduct(p) {
  return {
    _id: String(p._id),
    name: p.name || "Bella Seven Jewellery",
    category: p.category || "Jewellery",
    price: Number(p.price || 0),
    sellingPrice: getSellingPrice(p),
    image: (Array.isArray(p.images) && p.images[0]) || "/images/image/no-image.png",
    url: `/product-detail-page.html?id=${encodeURIComponent(p._id)}`,
  };
}

function parseMaxBudget(text) {
  const m = text.match(/(?:under|below|less than|within|upto|up to|max|budget|kam)\s*(?:rs\.?|₹|inr)?\s*(\d{2,6})/i);
  if (m) return Number(m[1]);
  const hin = text.match(/(\d{2,6})\s*(?:se\s*kam|ke\s*andar|tak|rupees|rs)/i);
  return hin ? Number(hin[1]) : null;
}

function extractTokens(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
    .map(fuzzyNormalizeWord);
}

function matchProducts(products, query) {
  const lower = query.toLowerCase();
  const maxBudget = parseMaxBudget(query);
  const tokens = extractTokens(query);

  let pool = products.filter((p) => Number(p.stock ?? 1) > 0);
  if (pool.length === 0) pool = [...products];

  if (maxBudget !== null) {
    pool = pool.filter((p) => getSellingPrice(p) <= maxBudget);
  }

  const wantsBest = /best\s*sell|trending|popular|famous|top/i.test(lower);
  const wantsNew = /new\s*arr|latest|fresh|recent/i.test(lower);
  const wantsSale = /sale|discount|offer|deal|cheap|sasta/i.test(lower);

  const scored = pool.map((p) => {
    let score = 0;
    const hay = `${p.name || ""} ${p.category || ""} ${p.description || ""}`.toLowerCase();
    for (const tk of tokens) {
      if ((p.category || "").toLowerCase().includes(tk)) score += 5;
      if ((p.name || "").toLowerCase().includes(tk)) score += 4;
      if (hay.includes(tk)) score += 2;
    }
    if (wantsBest && p.isBestSeller) score += 6;
    if (wantsNew && p.isNewArrival) score += 6;
    if (wantsSale && (p.isOnSale || getSellingPrice(p) < Number(p.price || 0))) score += 5;
    if (p.isBestSeller) score += 1;
    return { product: p, score };
  });

  const relevant = scored
    .filter((item) => item.score > 1 || (tokens.length === 0 && (maxBudget !== null || wantsBest || wantsNew || wantsSale)))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => serializeProduct(item.product));

  return { relevant, maxBudget, wantsBest, wantsNew, wantsSale };
}

function matchFaq(faqs, query) {
  const tokens = extractTokens(query);
  if (!tokens.length || !faqs.length) return null;
  let best = null;
  let bestScore = 0;

  for (const faq of faqs) {
    if (!isCleanFaq(faq)) continue;
    const qText = (faq.question || "").toLowerCase();
    const aText = (faq.answer || "").toLowerCase();
    let qMatches = 0;
    let aMatches = 0;

    for (const tk of tokens) {
      if (qText.includes(tk)) qMatches += 1;
      else if (aText.includes(tk)) aMatches += 1;
    }

    const weighted = qMatches * 2 + aMatches;
    if (qMatches >= 1 && weighted > bestScore) {
      bestScore = weighted;
      best = faq;
    }
  }

  return bestScore >= 2 ? best : null;
}

function matchBlogs(blogs, query) {
  const tokens = extractTokens(query);
  const wantsBlog = /blog|article|journal|guide|story|stories|style\s*tip|styling|trend/i.test(query);
  if (!blogs.length) return [];

  const matched = blogs
    .filter((b) => {
      const hay = `${b.title || ""} ${b.category || ""} ${(b.tags || []).join(" ")}`.toLowerCase();
      return tokens.some((tk) => hay.includes(tk));
    })
    .slice(0, 2);

  if (matched.length > 0) return matched;
  return wantsBlog ? blogs.slice(0, 2) : [];
}

function formatCouponLine(c) {
  const valueText = c.type === "percent" ? `${c.value}% OFF` : `₹${c.value} OFF`;
  const minText = Number(c.minOrder) > 0 ? ` on orders above ₹${c.minOrder}` : "";
  return `${c.code} (${valueText}${minText})`;
}

async function fetchStoreSnapshot() {
  const now = new Date();
  const [prodRes, catRes, couponRes, faqRes, blogRes] = await Promise.allSettled([
    Product.find().sort({ isBestSeller: -1, createdAt: -1 }).limit(80).lean(),
    Category.find().sort({ displayOrder: 1, name: 1 }).lean(),
    Coupon.find({
      active: true,
      $or: [{ expiry: null }, { expiry: { $exists: false } }, { expiry: { $gte: now } }],
    }).lean(),
    Faq.find({ active: true }).sort({ displayOrder: 1 }).limit(25).lean(),
    Blog.find({ published: true }).sort({ publishedAt: -1, createdAt: -1 }).limit(10).lean(),
  ]);

  return {
    products: prodRes.status === "fulfilled" && Array.isArray(prodRes.value) ? prodRes.value : [],
    categories: catRes.status === "fulfilled" && Array.isArray(catRes.value) ? catRes.value : [],
    coupons: couponRes.status === "fulfilled" && Array.isArray(couponRes.value) ? couponRes.value : [],
    faqs: faqRes.status === "fulfilled" && Array.isArray(faqRes.value) ? faqRes.value : [],
    blogs: blogRes.status === "fulfilled" && Array.isArray(blogRes.value) ? blogRes.value : [],
  };
}

function buildGroundedReply(message, snapshot) {
  const lower = message.toLowerCase();
  const { relevant, maxBudget, wantsBest, wantsNew } = matchProducts(snapshot.products, message);
  const faqMatch = matchFaq(snapshot.faqs, message);
  const blogMatches = matchBlogs(snapshot.blogs, message);
  const links = [];
  let suggestions = ["Best Sellers", "Active Coupons", "Show Earrings", "Jewellery Blogs"];

  if (/^(hi|hello|hey|hlo|namaste|hii)\b/i.test(lower.trim())) {
    const cats = snapshot.categories.map((c) => c.name).filter(Boolean).slice(0, 6);
    const catLine = cats.length ? `Our popular categories: ${cats.join(", ")}.` : "";
    return {
      reply: `Welcome to Bella Seven! ✨ I am your AI Jewellery Stylist. Tell me what you're looking for (for example: "party rings under ₹1000", "best seller necklaces", "active offers", or "ring size guide"). ${catLine}`.trim(),
      products: relevant.slice(0, 3),
      links: [{ label: "Explore Shop", url: "/shop.html" }, { label: "Read Blogs", url: "/blogs.html" }],
      suggestions,
    };
  }

  if (/coupon|offer|discount|promo|code|voucher|deal/i.test(lower)) {
    if (snapshot.coupons.length > 0) {
      const list = snapshot.coupons.slice(0, 4).map(formatCouponLine).join(" • ");
      return {
        reply: `Here are Bella Seven's active offers right now: ${list}. Apply the code at checkout to unlock your savings ✨`,
        products: relevant,
        links: [{ label: "Go to Shop", url: "/shop.html" }, { label: "View Cart", url: "/cart.html" }],
        suggestions: ["Best Sellers", "Rings under ₹1000", "Shipping Info", "Jewellery Blogs"],
      };
    }
    return {
      reply: "Keep an eye on our top offer bar for seasonal launches! Browse our current collection or subscribe to our newsletter in the footer for exclusive offers.",
      products: [],
      links: [{ label: "Browse Collection", url: "/shop.html" }],
      suggestions,
    };
  }

  if (/ship|deliver|dispatch|pincode|track|order|return|exchange|refund|warranty/i.test(lower)) {
    const isTrackQuery = /\btrack/i.test(lower);
    const faqMatchesIntent =
      faqMatch && (!isTrackQuery || /\btrack/i.test(`${faqMatch.question} ${faqMatch.answer}`));
    const faqText = faqMatchesIntent ? `${faqMatch.question}: ${faqMatch.answer}` : "";
    const defaultPolicy = /return|exchange|refund/i.test(lower)
      ? "For returns or exchanges, check our Returns Policy page or reach out with your Order ID via Contact Us / WhatsApp."
      : "You can track your placed orders anytime from the My Orders page, or check doorstep delivery speed on any product page using your pincode.";
    return {
      reply: faqText || defaultPolicy,
      products: [],
      links: [
        { label: "My Orders", url: "/pages/my-orders.html" },
        { label: "Shipping Info", url: "/pages/shipping.html" },
        { label: "Returns", url: "/pages/returns.html" },
        { label: "Contact Us", url: "/contact.html" },
      ],
      suggestions: ["Active Coupons", "Best Sellers", "Size Guide", "Jewellery Blogs"],
    };
  }

  if (/size|fit|measurement|finger|bangle\s*size|bracelet\s*size/i.test(lower)) {
    return {
      reply: "You can check exact measurements on our Luxury Size Guide section on the homepage—it covers ring, bangle, and necklace sizing step by step so your jewellery fits comfortably.",
      products: relevant,
      links: [{ label: "Open Size Guide", url: "/#luxurySizeGuideSection" }, { label: "Shop All", url: "/shop.html" }],
      suggestions: ["Show Rings", "Show Bangles", "Best Sellers"],
    };
  }

  if (/blog|article|journal|guide|story|stories|style\s*tip|styling/i.test(lower)) {
    if (blogMatches.length > 0) {
      links.push(...blogMatches.map((b) => ({ label: b.title, url: `/blog-detail.html?id=${encodeURIComponent(b.slug || b._id)}` })));
    }
    links.push({ label: "All Blogs", url: "/blogs.html" });
    return {
      reply: blogMatches.length
        ? "Here are Bella Seven styling stories you might love:"
        : "Explore all Bella Seven jewellery styling guides and trend articles on our Journal:",
      products: [],
      links,
      suggestions: ["Party-ready Rings", "Best Sellers", "Active Coupons"],
    };
  }

  if (relevant.length > 0) {
    const intro = maxBudget !== null
      ? `Here are curated Bella Seven pieces under ₹${maxBudget.toLocaleString("en-IN")}:`
      : wantsBest
        ? "Here are Bella Seven's popular best-sellers right now:"
        : wantsNew
          ? "Check out our latest new arrivals at Bella Seven:"
          : "I found these matching pieces from the Bella Seven collection:";
    if (blogMatches.length > 0) {
      links.push(...blogMatches.map((b) => ({ label: `Story: ${b.title}`, url: `/blog-detail.html?id=${encodeURIComponent(b.slug || b._id)}` })));
    }
    links.push({ label: "View Full Shop", url: "/shop.html" });
    return { reply: intro, products: relevant, links, suggestions };
  }

  const requestedType = detectRequestedJewelleryType(message, snapshot.categories);
  if (requestedType || maxBudget !== null) {
    const available = snapshot.products.filter((p) => Number(p.stock ?? 1) > 0).slice(0, 3).map(serializeProduct);
    const typeLabel = requestedType || "matching jewellery";
    const budgetSuffix = maxBudget !== null ? ` under ₹${maxBudget.toLocaleString("en-IN")}` : "";
    const msg = available.length > 0
      ? `Abhi humari store me ${typeLabel}${budgetSuffix} listed nahi hain. Tab tak aap humari available Bella Seven collection dekh sakte hain ✨`
      : `Abhi humari store me ${typeLabel}${budgetSuffix} listed nahi hain — jaldi hi naye designs add ho rahe hain!`;
    if (blogMatches.length > 0) {
      links.push(...blogMatches.map((b) => ({ label: b.title, url: `/blog-detail.html?id=${encodeURIComponent(b.slug || b._id)}` })));
    }
    links.push({ label: "Browse All Shop", url: "/shop.html" });
    return { reply: msg, products: available, links, suggestions };
  }

  if (faqMatch) {
    return {
      reply: `${faqMatch.question}: ${faqMatch.answer}`,
      products: [],
      links: [{ label: "All FAQs", url: "/pages/faq.html" }, { label: "Contact Us", url: "/contact.html" }],
      suggestions,
    };
  }

  return {
    reply: "I can help you discover rings, necklaces, earrings, bangles, active coupon codes, sizing, or styling blogs! Try asking something like \"Party rings under ₹1500\" or \"Active offers\".",
    products: snapshot.products.slice(0, 3).map(serializeProduct),
    links: [{ label: "Explore Shop", url: "/shop.html" }, { label: "Blogs", url: "/blogs.html" }],
    suggestions,
  };
}

async function callExternalAi(message, history, snapshot, fallback) {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (!geminiKey && !openaiKey) return null;

  const catalogContext = snapshot.products.slice(0, 20).map((p) => {
    return `${p.name} (${p.category || "Jewellery"}, ₹${getSellingPrice(p)})`;
  }).join("; ");
  const couponContext = snapshot.coupons.slice(0, 5).map(formatCouponLine).join("; ") || "None";

  const systemPrompt = [
    "You are Bella Seven AI Jewellery Stylist & Shopping Assistant for an Indian luxury & fashion jewellery brand (Bella Seven).",
    "Be warm, concise (2-4 sentences), helpful in English or Hinglish matching the user's tone, and only recommend items/coupons from the store data provided.",
    `Catalog highlights: ${catalogContext || "Browse /shop.html"}.`,
    `Active coupons: ${couponContext}.`,
    "Key pages: /shop.html, /blogs.html, /#luxurySizeGuideSection, /pages/my-orders.html, /contact.html.",
  ].join(" ");

  try {
    if (geminiKey) {
      const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
      const contents = [
        ...(Array.isArray(history) ? history.slice(-6) : []).map((h) => ({
          role: h.role === "assistant" ? "model" : "user",
          parts: [{ text: String(h.text || "") }],
        })),
        { role: "user", parts: [{ text: `${systemPrompt}\n\nCustomer: ${message}` }] },
      ];
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents, generationConfig: { maxOutputTokens: 260, temperature: 0.6 } }),
        }
      );
      const data = await resp.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (resp.ok && text) return { mode: "gemini", reply: text };
    }

    if (openaiKey) {
      const messages = [
        { role: "system", content: systemPrompt },
        ...(Array.isArray(history) ? history.slice(-6) : []).map((h) => ({
          role: h.role === "assistant" ? "assistant" : "user",
          content: String(h.text || ""),
        })),
        { role: "user", content: message },
      ];
      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
          messages,
          max_tokens: 260,
          temperature: 0.6,
        }),
      });
      const data = await resp.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (resp.ok && text) return { mode: "openai", reply: text };
    }
  } catch (err) {
    console.error("EXTERNAL AI CHAT ERROR:", err.message || err);
  }

  return null;
}

router.post("/chat", async (req, res) => {
  try {
    const rawMsg = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!rawMsg) {
      return res.status(400).json({
        success: false,
        message: "Please type a message to chat with Bella Seven AI.",
      });
    }

    const message = rawMsg.slice(0, 600);
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    const snapshot = await fetchStoreSnapshot();
    const grounded = buildGroundedReply(message, snapshot);
    const llm = await callExternalAi(message, history, snapshot, grounded);

    return res.json({
      success: true,
      mode: llm ? llm.mode : "concierge",
      reply: llm ? llm.reply : grounded.reply,
      products: grounded.products,
      links: grounded.links,
      suggestions: grounded.suggestions,
    });
  } catch (err) {
    console.error("AI CHAT ROUTE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Bella Seven AI is temporarily unavailable. Please try again.",
    });
  }
});

module.exports = router;
