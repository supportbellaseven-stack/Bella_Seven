const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get("id");

let currentProduct = null;
let productImages = [];
let activeImageIndex = 0;
let selectedColor = null;
let selectedShade = null;
let quantity = 1;
let selectedRating = 5;

function getSellingPrice(product) {
  const original = Number(product.price);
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

function formatINR(value) {
  const num = Number(value || 0);
  return `Rs. ${num.toLocaleString("en-IN")}`;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ===== SIDEBAR & AUTH ===== */
function toggleMenu(e) {
  if (e) e.stopPropagation();
  document.getElementById("sidebar")?.classList.toggle("active");
  document.getElementById("overlay")?.classList.toggle("active");
}

function closeMenu() {
  document.getElementById("sidebar")?.classList.remove("active");
  document.getElementById("overlay")?.classList.remove("active");
}

function logout() {
  localStorage.removeItem("user");
  localStorage.removeItem("userToken");
  window.location.reload();
}

function initSidebarAuth() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const authArea = document.getElementById("authArea");
  const authActionArea = document.getElementById("authActionArea");

  if (authArea) {
    authArea.replaceChildren();
    const wrap = document.createElement("div");
    wrap.className = user ? "user-profile" : "guest-profile";

    const avatar = document.createElement("div");
    avatar.className = "user-avatar";
    avatar.innerHTML = '<i class="fa-solid fa-user"></i>';

    const details = document.createElement("div");
    details.className = "user-details";
    const h3 = document.createElement("h3");
    h3.textContent = user ? user.name || "Bella User" : "Guest";
    const p = document.createElement("p");
    p.textContent = user ? user.email || user.phone || "" : "Please Login";

    details.append(h3, p);
    wrap.append(avatar, details);
    authArea.appendChild(wrap);
  }

  if (authActionArea) {
    if (user) {
      authActionArea.innerHTML = `
        <a href="#" onclick="logout(); return false;">
          <i class="fa-solid fa-right-from-bracket"></i>
          Logout
        </a>
      `;
    } else {
      authActionArea.innerHTML = `
        <a href="/pages/login.html" data-page="login">
          <i class="fa-solid fa-right-to-bracket"></i>
          Login
        </a>
      `;
    }
  }
}

function updateStoreCounts() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];

  const totalQty = cart.reduce(
    (sum, item) => sum + Number(item.qty || item.quantity || 1),
    0,
  );

  const floatingCartCount = document.getElementById("cartCount");
  if (floatingCartCount) floatingCartCount.textContent = totalQty;

  const sidebarCartBadge = document.getElementById("cartBadge");
  if (sidebarCartBadge) sidebarCartBadge.textContent = totalQty;

  const sidebarWishlistBadge = document.getElementById("wishlistBadge");
  if (sidebarWishlistBadge) sidebarWishlistBadge.textContent = wishlist.length;

  const floatingWishlistCount = document.getElementById("wishlistCount");
  if (floatingWishlistCount) floatingWishlistCount.textContent = wishlist.length;
}

/* ===== GALLERY & LIGHTBOX ===== */
function setActiveImage(index) {
  if (!productImages.length) return;
  activeImageIndex =
    ((index % productImages.length) + productImages.length) %
    productImages.length;

  const mainImg = document.getElementById("pdpMainImg");
  if (mainImg) {
    mainImg.src = productImages[activeImageIndex];
  }

  document.querySelectorAll(".pdp-thumb-btn").forEach((btn, idx) => {
    btn.classList.toggle("active", idx === activeImageIndex);
  });

  const lightboxImg = document.getElementById("lightboxImg");
  if (lightboxImg) {
    lightboxImg.src = productImages[activeImageIndex];
  }
}

function renderGallery(product, preferredImage = "") {
  const baseImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images.filter(Boolean)
      : product.image
        ? [product.image]
        : [];
  const shadeImages = Array.isArray(product.colors)
    ? product.colors.map((c) => c?.image).filter(Boolean)
    : [];

  const merged = [];
  if (preferredImage) merged.push(preferredImage);
  [...baseImages, ...shadeImages].forEach((src) => {
    if (src && !merged.includes(src)) merged.push(src);
  });

  if (merged.length === 0) merged.push("/images/image/no-image.png");
  productImages = merged.slice(0, 8);

  const thumbsWrap = document.getElementById("pdpThumbs");
  thumbsWrap.replaceChildren();

  productImages.forEach((src, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pdp-thumb-btn";
    btn.setAttribute("aria-label", `View image ${index + 1}`);

    const img = document.createElement("img");
    img.src = src;
    img.alt = `${product.name || "Jewellery"} view ${index + 1}`;
    btn.appendChild(img);

    btn.addEventListener("click", () => setActiveImage(index));
    thumbsWrap.appendChild(btn);
  });

  setActiveImage(0);
}

function openLightbox() {
  const lb = document.getElementById("pdpLightbox");
  const lbImg = document.getElementById("lightboxImg");
  if (!lb || !lbImg || !productImages.length) return;
  lbImg.src = productImages[activeImageIndex];
  lb.style.display = "flex";
}

function closeLightbox() {
  const lb = document.getElementById("pdpLightbox");
  if (lb) lb.style.display = "none";
}

/* ===== WISHLIST & CART ===== */
function isProductWishlisted(id) {
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
  return wishlist.some((item) => (item._id || item) === id);
}

function syncWishlistButton() {
  if (!currentProduct) return;
  const btn = document.getElementById("pdpWishlistBtn");
  if (!btn) return;
  const active = isProductWishlisted(currentProduct._id);
  btn.classList.toggle("wishlisted", active);
  btn.innerHTML = active
    ? '<i class="fa-solid fa-heart"></i>'
    : '<i class="fa-regular fa-heart"></i>';
}

function toggleProductWishlist() {
  if (typeof window.requireCustomerLogin === "function" && !window.requireCustomerLogin()) {
    return;
  }
  if (!currentProduct) return;
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
  const idx = wishlist.findIndex(
    (item) => (item._id || item) === currentProduct._id,
  );

  if (idx !== -1) {
    wishlist.splice(idx, 1);
    showToast("Removed from wishlist");
  } else {
    wishlist.push(currentProduct);
    showToast("Added to wishlist ❤️");
  }

  localStorage.setItem("wishlist", JSON.stringify(wishlist));
  syncWishlistButton();
  updateStoreCounts();
}

function addCurrentProductToCart(redirectToCheckout = false) {
  if (typeof window.requireCustomerLogin === "function" && !window.requireCustomerLogin()) {
    return;
  }
  if (!currentProduct) return;
  const stock = Number(currentProduct.stock || 0);
  if (stock <= 0) {
    showToast("This product is currently out of stock.");
    return;
  }

  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const existing = cart.find(
    (item) =>
      item._id === currentProduct._id &&
      (item.selectedColor || "") === (selectedColor || ""),
  );

  const sellingPrice = getSellingPrice(currentProduct);
  const originalPrice = Number(currentProduct.price);
  const chosenImage =
    selectedShade?.image || productImages[0] || currentProduct.images?.[0] || "";

  if (existing) {
    const nextQty = existing.qty + quantity;
    if (nextQty > stock) {
      showToast(`Only ${stock} units available in stock.`);
      return;
    }
    existing.qty = nextQty;
    existing.price = sellingPrice;
    existing.originalPrice = originalPrice;
    if (chosenImage) existing.image = chosenImage;
  } else {
    if (quantity > stock) {
      showToast(`Only ${stock} units available in stock.`);
      return;
    }
    cart.push({
      _id: currentProduct._id,
      name: currentProduct.name,
      price: sellingPrice,
      originalPrice,
      image: chosenImage,
      selectedColor: selectedColor || "",
      qty: quantity,
    });
  }

  localStorage.setItem("cart", JSON.stringify(cart));
  updateStoreCounts();

  if (redirectToCheckout) {
    window.location.href = "/checkout-page.html";
  } else {
    showToast(`${currentProduct.name} added to cart 🛒`);
  }
}

/* ===== QUANTITY STEPPER ===== */
function updateQtyDisplay() {
  const el = document.getElementById("qtyValue");
  if (el) el.textContent = String(quantity);
}

/* ===== TABS RENDERING ===== */
function createBulletList(items) {
  const ul = document.createElement("ul");
  ul.className = "pdp-spec-list";
  items.forEach((line) => {
    const li = document.createElement("li");
    li.textContent = line;
    ul.appendChild(li);
  });
  return ul;
}

function renderProductTabs(product) {
  const descPanel = document.getElementById("tab-description");
  descPanel.replaceChildren();

  if (product.description) {
    const overviewBlock = document.createElement("div");
    overviewBlock.className = "pdp-tab-block";
    const p = document.createElement("p");
    p.style.whiteSpace = "pre-line";
    p.textContent = product.description;
    overviewBlock.appendChild(p);
    descPanel.appendChild(overviewBlock);
  }

  // Details Block
  const d = product.details || {};
  const detailBullets = [];
  if (d.material) detailBullets.push(`Base Material: ${d.material}`);
  if (d.plating) detailBullets.push(`Plating: ${d.plating}`);
  if (d.stone) detailBullets.push(`Stone: ${d.stone}`);
  if (d.finish) detailBullets.push(`Finish: ${d.finish}`);
  if (d.inTheBox) detailBullets.push(`In the Box: ${d.inTheBox}`);
  if (Array.isArray(d.extra)) {
    d.extra.forEach((line) => {
      if (line && typeof line === "string" && line.trim()) {
        detailBullets.push(line.trim());
      }
    });
  }

  if (detailBullets.length === 0) {
    detailBullets.push(
      "Base Material: Premium Skin-Friendly Jewellery Alloy",
      "Finish: Handcrafted Bella Seven Signature Finish",
      `Category: ${product.category || "Fine Jewellery"}`,
      "In the Box: Jewellery Piece in Signature Bella Seven Gift Box",
    );
  }

  const detailsBlock = document.createElement("div");
  detailsBlock.className = "pdp-tab-block";
  const detailsH3 = document.createElement("h3");
  detailsH3.textContent = "Details";
  detailsBlock.append(detailsH3, createBulletList(detailBullets));
  descPanel.appendChild(detailsBlock);

  // Size And Fit Block
  const saf = product.sizeAndFit || {};
  const leftSpecs = Array.isArray(saf.leftSpecs) ? saf.leftSpecs : [];
  const rightSpecs = Array.isArray(saf.rightSpecs) ? saf.rightSpecs : [];

  if (leftSpecs.length > 0 || rightSpecs.length > 0) {
    const safBlock = document.createElement("div");
    safBlock.className = "pdp-tab-block";
    const safH3 = document.createElement("h3");
    safH3.textContent = "Size And Fit";
    safBlock.appendChild(safH3);

    const grid = document.createElement("div");
    grid.className = "pdp-size-fit-grid";

    if (leftSpecs.length > 0) {
      const col = document.createElement("div");
      const h4 = document.createElement("h4");
      h4.textContent = saf.leftTitle || "Measurements";
      col.append(h4, createBulletList(leftSpecs));
      grid.appendChild(col);
    }

    if (rightSpecs.length > 0) {
      const col = document.createElement("div");
      const h4 = document.createElement("h4");
      h4.textContent = saf.rightTitle || "Fit & Closure";
      col.append(h4, createBulletList(rightSpecs));
      grid.appendChild(col);
    }

    safBlock.appendChild(grid);
    descPanel.appendChild(safBlock);
  }

  // Note block
  const customNotes = saf.note
    ? saf.note
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const noteBullets =
    customNotes.length > 0
      ? customNotes
      : [
          "Actual product colors might vary slightly from what appears in the photographs due to lighting conditions during studio photography.",
          "Dimensions are crafted with care and should be treated as approximate measurements.",
        ];

  const noteBlock = document.createElement("div");
  noteBlock.className = "pdp-tab-block";
  const noteH4 = document.createElement("h4");
  noteH4.textContent = "Note –";
  noteBlock.append(noteH4, createBulletList(noteBullets));
  descPanel.appendChild(noteBlock);

  function renderPolicyTab(panelId, heading, customText, fallbackBullets) {
    const panel = document.getElementById(panelId);
    panel.replaceChildren();
    const block = document.createElement("div");
    block.className = "pdp-tab-block";
    const titleEl = document.createElement("h3");
    titleEl.textContent = heading;
    block.appendChild(titleEl);

    if (customText) {
      const lines = customText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (lines.length > 1) {
        block.appendChild(createBulletList(lines));
      } else {
        const p = document.createElement("p");
        p.textContent = customText;
        block.appendChild(p);
      }
    } else {
      block.appendChild(createBulletList(fallbackBullets));
    }
    panel.appendChild(block);
  }

  renderPolicyTab(
    "tab-shipping",
    "Shipping & Returns",
    product.shippingAndReturn,
    [
      "Orders are typically dispatched within 24–48 business hours with insured pan-India courier partners.",
      "Standard delivery takes 3–6 business days depending on your destination PIN code.",
      "5-Day Easy Returns & Exchanges: Return unused jewellery in original packaging with all tags intact within 5 days of delivery.",
      "For unboxing claims, please retain the original packaging and record a clear parcel opening video.",
    ],
  );

  renderPolicyTab(
    "tab-care",
    "Jewellery Care Instructions",
    product.jewelleryCare,
    [
      "Keep jewellery away from direct contact with perfumes, hairsprays, lotions, and water.",
      "Always wear your jewellery after completing makeup and fragrance application.",
      "Gently wipe with a soft, lint-free dry cloth after each use to preserve luster.",
      "Store individual pieces separately inside the zip pouch or Bella Seven airtight gift box.",
    ],
  );

  renderPolicyTab(
    "tab-additional",
    "Additional Information",
    product.additionalInfo,
    [
      "Brand: Bella Seven Jewellery",
      `Collection / Category: ${product.category || "Fine Jewellery"}`,
      "Country of Origin: India",
      "Customer Care: support@bellaseven.com | +91 78785 66369",
    ],
  );

  // Bind tab switching
  document.querySelectorAll(".pdp-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      document
        .querySelectorAll(".pdp-tab-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".pdp-tab-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${target}`);
      });
    });
  });

  document.getElementById("pdpTabsSection").style.display = "block";
}

/* ===== PIN CODE CHECK ===== */
function formatEstimatedRange() {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() + 3);
  const end = new Date(now);
  end.setDate(now.getDate() + 5);
  const opts = { month: "short", day: "numeric" };
  return `${start.toLocaleDateString("en-US", opts)} – ${end.toLocaleDateString("en-US", opts)}`;
}

async function handleCheckPincode() {
  const input = document.getElementById("pincodeInput");
  const resultEl = document.getElementById("pincodeResult");
  const subEl = document.getElementById("pincodeSubNote");
  const pincode = (input?.value || "").trim();

  resultEl.classList.remove("error");

  if (!/^\d{6}$/.test(pincode)) {
    resultEl.classList.add("error");
    resultEl.textContent = "Please enter a valid 6-digit Indian PIN code.";
    if (subEl) subEl.textContent = "";
    return;
  }

  resultEl.textContent = "Checking delivery availability...";
  if (subEl) subEl.textContent = "";

  try {
    const res = await fetch(`/api/pincode/${encodeURIComponent(pincode)}`);
    const json = await res.json();

    if (!res.ok || !json.success) {
      resultEl.classList.add("error");
      resultEl.textContent =
        json.message || "Serviceability check unavailable for this PIN code.";
      if (subEl) {
        subEl.textContent = "Contact WhatsApp support for express assistance.";
      }
      return;
    }

    const d = json.data || {};
    const place = [d.city || d.district, d.state].filter(Boolean).join(", ");
    resultEl.textContent = `Get this by ${formatEstimatedRange()} (Estimated).`;
    if (subEl) {
      subEl.textContent = place
        ? `Express & Cash on Delivery available to ${place} (${pincode}).`
        : `Delivery available to PIN ${pincode}.`;
    }
  } catch (err) {
    console.error("Pincode check error:", err);
    resultEl.classList.add("error");
    resultEl.textContent = "Unable to check PIN code right now.";
  }
}

/* ===== RELATED PRODUCTS ===== */
async function loadRelatedProducts(product) {
  try {
    const res = await fetch("/api/products");
    const products = await res.json();
    const list = Array.isArray(products) ? products : [];
    window.allProducts = list;

    const sameCategory = list.filter(
      (p) =>
        p._id !== product._id &&
        (p.category || "").toLowerCase() ===
          (product.category || "").toLowerCase(),
    );

    const others = list.filter(
      (p) =>
        p._id !== product._id &&
        (p.category || "").toLowerCase() !==
          (product.category || "").toLowerCase(),
    );

    const related = [...sameCategory, ...others].slice(0, 4);
    const grid = document.getElementById("pdpRelatedGrid");
    grid.replaceChildren();

    if (related.length === 0) {
      const empty = document.createElement("div");
      empty.className = "pdp-related-empty";

      const p = document.createElement("p");
      p.textContent =
        "More handcrafted Bella Seven creations are being added to this collection.";

      const link = document.createElement("a");
      link.href = "/shop.html";
      link.textContent = "Explore All Jewellery";

      empty.append(p, link);
      grid.appendChild(empty);
      document.getElementById("pdpRelatedSection").style.display = "block";
      return;
    }

    related.forEach((item) => {
      const a = document.createElement("a");
      a.className = "pdp-related-card";
      a.href = `/product-detail-page.html?id=${encodeURIComponent(item._id)}`;

      const imgBox = document.createElement("div");
      imgBox.className = "pdp-related-img";
      const img = document.createElement("img");
      img.src = item.images?.[0] || item.image || "/images/image/no-image.png";
      img.alt = item.name || "Related jewellery";
      imgBox.appendChild(img);

      const nameEl = document.createElement("div");
      nameEl.className = "pdp-related-name";
      nameEl.textContent = item.name || "";

      const priceEl = document.createElement("div");
      priceEl.className = "pdp-related-price";
      const selling = getSellingPrice(item);
      priceEl.textContent = formatINR(selling);

      if (selling < Number(item.price)) {
        const oldSpan = document.createElement("span");
        oldSpan.className = "pdp-related-old";
        oldSpan.textContent = formatINR(item.price);
        priceEl.appendChild(oldSpan);
      }

      a.append(imgBox, nameEl, priceEl);
      grid.appendChild(a);
    });

    document.getElementById("pdpRelatedSection").style.display = "block";
  } catch (err) {
    console.error("Related products load error:", err);
  }
}

/* ===== CUSTOMER REVIEWS & ELIGIBILITY ===== */
function starString(count) {
  const s = Math.min(5, Math.max(1, Math.round(Number(count) || 5)));
  return "★".repeat(s) + "☆".repeat(5 - s);
}

async function loadReviewsAndEligibility() {
  if (!productId) return;

  try {
    const revRes = await fetch(
      `/api/reviews/product/${encodeURIComponent(productId)}`,
    );
    const revData = await revRes.json();
    const reviews = Array.isArray(revData.reviews) ? revData.reviews : [];
    const summary = revData.summary || {
      averageRating: 0,
      totalReviews: 0,
      breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };

    // Update top hero inline rating & trust pill
    if (summary.totalReviews > 0) {
      document.getElementById("pdpRatingInline").style.display = "flex";
      document.getElementById("pdpStarsInline").textContent = starString(
        summary.averageRating,
      );
      document.getElementById("pdpReviewCountLink").textContent =
        `${summary.averageRating} (${summary.totalReviews} ${summary.totalReviews === 1 ? "Review" : "Reviews"})`;
      document.getElementById("pdpTrustReviewText").textContent =
        `${summary.averageRating} ★ (${summary.totalReviews} Reviews)`;
    }

    // Update review section header summary
    document.getElementById("summaryStarsDisplay").textContent =
      summary.totalReviews > 0 ? starString(summary.averageRating) : "☆☆☆☆☆";
    document.getElementById("summaryAvgValue").textContent =
      summary.totalReviews > 0 ? String(summary.averageRating) : "0.0";
    document.getElementById("summaryTotalText").textContent =
      `Based on ${summary.totalReviews} ${summary.totalReviews === 1 ? "review" : "reviews"}`;

    const barsContainer = document.getElementById("summaryBarsContainer");
    barsContainer.replaceChildren();
    [5, 4, 3, 2, 1].forEach((star) => {
      const count = Number(summary.breakdown?.[star] || 0);
      const pct =
        summary.totalReviews > 0
          ? Math.round((count / summary.totalReviews) * 100)
          : 0;

      const row = document.createElement("div");
      row.className = "pdp-bar-row";

      const starsCol = document.createElement("span");
      starsCol.className = "pdp-bar-stars";
      starsCol.textContent = "★".repeat(star) + "☆".repeat(5 - star);

      const track = document.createElement("div");
      track.className = "pdp-bar-track";
      const fill = document.createElement("div");
      fill.className = "pdp-bar-fill";
      fill.style.width = `${pct}%`;
      track.appendChild(fill);

      const countCol = document.createElement("span");
      countCol.className = "pdp-bar-count";
      countCol.textContent = String(count);

      row.append(starsCol, track, countCol);
      barsContainer.appendChild(row);
    });

    // Render review cards
    const listEl = document.getElementById("pdpReviewsList");
    listEl.replaceChildren();

    if (reviews.length === 0) {
      const empty = document.createElement("div");
      empty.className = "pdp-reviews-empty";
      empty.textContent =
        "No reviews yet. Customers can review this piece once their order is delivered.";
      listEl.appendChild(empty);
    } else {
      reviews.forEach((rev) => {
        const card = document.createElement("article");
        card.className = "pdp-review-card";

        const head = document.createElement("div");
        head.className = "pdp-review-card-head";

        const name = document.createElement("span");
        name.className = "pdp-reviewer-name";
        name.textContent = rev.reviewerName || "Bella Seven Customer";
        head.appendChild(name);

        if (rev.verifiedPurchase) {
          const badge = document.createElement("span");
          badge.className = "pdp-review-verified";
          badge.innerHTML =
            '<i class="fa-solid fa-circle-check"></i> Verified Buyer';
          head.appendChild(badge);
        }

        const stars = document.createElement("div");
        stars.className = "pdp-review-stars";
        stars.textContent = starString(rev.rating);

        card.append(head, stars);

        if (rev.title) {
          const title = document.createElement("div");
          title.className = "pdp-review-title";
          title.textContent = rev.title;
          card.appendChild(title);
        }

        const comment = document.createElement("p");
        comment.className = "pdp-review-comment";
        comment.textContent = rev.comment || "";
        card.appendChild(comment);

        if (rev.createdAt) {
          const date = document.createElement("div");
          date.className = "pdp-review-date";
          date.textContent = new Date(rev.createdAt).toLocaleDateString(
            "en-IN",
            {
              day: "2-digit",
              month: "short",
              year: "numeric",
            },
          );
          card.appendChild(date);
        }

        listEl.appendChild(card);
      });
    }

    document.getElementById("reviewsSection").style.display = "block";
  } catch (err) {
    console.error("Load reviews error:", err);
  }

  // Check verified delivery eligibility for review submission
  const eligText = document.getElementById("reviewEligibilityText");
  const eligActions = document.getElementById("reviewEligibilityActions");
  const formEl = document.getElementById("customerReviewForm");

  const token = localStorage.getItem("userToken");
  const user = JSON.parse(localStorage.getItem("user") || "null");

  eligActions.replaceChildren();

  if (!token || !user) {
    eligText.textContent =
      "Only verified customers whose order has been delivered can write a review.";
    const loginLink = document.createElement("a");
    loginLink.className = "pdp-action-pill-btn";
    loginLink.href = "/pages/login.html";
    loginLink.textContent = "Login to Review";
    eligActions.appendChild(loginLink);
    formEl.style.display = "none";
    return;
  }

  try {
    const eligRes = await fetch(
      `/api/reviews/eligibility/${encodeURIComponent(productId)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const eligData = await eligRes.json();

    if (eligData.canReview) {
      eligText.textContent =
        "Your delivered order is verified! Share your experience below.";
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "pdp-action-pill-btn";
      toggleBtn.textContent = "Write a Review";
      toggleBtn.addEventListener("click", () => {
        formEl.style.display =
          formEl.style.display === "none" ? "block" : "none";
      });
      eligActions.appendChild(toggleBtn);
      document.getElementById("custReviewerName").value = user.name || "";
      formEl.style.display = "block";
    } else if (eligData.alreadyReviewed) {
      eligText.textContent =
        "Thank you! You have already submitted a review for this jewellery piece.";
      formEl.style.display = "none";
    } else {
      eligText.textContent =
        eligData.reason ||
        "Reviews are unlocked after your order for this product is delivered.";
      formEl.style.display = "none";
    }
  } catch (err) {
    console.error("Eligibility check error:", err);
    eligText.textContent =
      "Reviews are available for verified delivered customers.";
  }
}

function bindReviewForm() {
  const starBtns = document.querySelectorAll("#custStarPicker button");
  starBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRating = Number(btn.dataset.star) || 5;
      starBtns.forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.star) <= selectedRating);
      });
    });
  });

  const form = document.getElementById("customerReviewForm");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("userToken");
    if (!token) {
      window.location.href = "/pages/login.html";
      return;
    }

    const submitBtn = document.getElementById("submitReviewBtn");
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";

    try {
      const res = await fetch(
        `/api/reviews/product/${encodeURIComponent(productId)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            reviewerName: document
              .getElementById("custReviewerName")
              .value.trim(),
            rating: selectedRating,
            title: document.getElementById("custReviewTitle").value.trim(),
            comment: document.getElementById("custReviewComment").value.trim(),
          }),
        },
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Unable to publish review.");
      }

      showToast(data.message || "Review published!");
      form.reset();
      form.style.display = "none";
      await loadReviewsAndEligibility();
    } catch (err) {
      showToast(err.message || "Could not submit review");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Review";
    }
  });
}

/* ===== NEWSLETTER ===== */
async function subscribeNewsletter() {
  const emailInput = document.getElementById("newsletterEmail");
  const email = (emailInput?.value || "").trim();
  if (!email) {
    showToast("Please enter a valid email address.");
    return;
  }
  try {
    const res = await fetch("/api/newsletter/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    showToast(data.message || "Subscribed successfully!");
    if (res.ok && emailInput) emailInput.value = "";
  } catch (err) {
    console.error("Newsletter error:", err);
    showToast("Unable to subscribe right now.");
  }
}

/* ===== INIT PRODUCT PAGE ===== */
function buildProductShades(product) {
  const mainImg =
    (Array.isArray(product.images) && product.images.find(Boolean)) ||
    product.image ||
    "";
  const rawColors = Array.isArray(product.colors)
    ? product.colors.filter((c) => c && c.name)
    : [];

  const whiteIdx = rawColors.findIndex(
    (c) =>
      c.name.trim().toLowerCase() === "white" ||
      (mainImg && c.image && c.image === mainImg),
  );

  if (whiteIdx !== -1) {
    const existing = {
      name: rawColors[whiteIdx].name || "White",
      hex: rawColors[whiteIdx].hex || "#ffffff",
      image: rawColors[whiteIdx].image || mainImg,
    };
    const rest = rawColors.filter((_, i) => i !== whiteIdx);
    return [existing, ...rest];
  }

  if (mainImg) {
    return [{ name: "White", hex: "#ffffff", image: mainImg }, ...rawColors];
  }

  return rawColors;
}

function renderProductDetails(product) {
  currentProduct = product;
  document.title = `${product.name} | Bella Seven`;

  // Breadcrumb
  document.getElementById("crumbCategory").textContent =
    product.category || "Jewellery";
  document.getElementById("crumbName").textContent = product.name || "";

  // Gallery (auto-select requested ?shade= or first shade — White for main uploaded product image)
  const colors = buildProductShades(product);
  const requestedShade = (
    new URLSearchParams(window.location.search).get("shade") || ""
  )
    .trim()
    .toLowerCase();
  const matchedIdx = requestedShade
    ? colors.findIndex(
        (c) => (c.name || "").trim().toLowerCase() === requestedShade,
      )
    : -1;
  selectedShade = (matchedIdx !== -1 ? colors[matchedIdx] : colors[0]) || null;
  selectedColor = selectedShade?.name || null;
  renderGallery(product, selectedShade?.image || "");

  // Top badges
  const topBadges = document.getElementById("pdpTopBadges");
  topBadges.replaceChildren();
  if (product.isBestSeller) {
    const b = document.createElement("span");
    b.className = "pdp-pill-tag";
    b.textContent = "Best Seller";
    topBadges.appendChild(b);
  }
  if (product.isNewArrival) {
    const b = document.createElement("span");
    b.className = "pdp-pill-tag";
    b.textContent = "New Arrival";
    topBadges.appendChild(b);
  }

  document.getElementById("pdpTitle").textContent = product.name || "";

  // Prices
  const original = Number(product.price);
  const selling = getSellingPrice(product);
  document.getElementById("pdpSellingPrice").textContent = formatINR(selling);

  const origEl = document.getElementById("pdpOriginalPrice");
  const discBadge = document.getElementById("pdpDiscountBadge");
  if (selling < original) {
    const pct = Math.round(((original - selling) / original) * 100);
    origEl.textContent = formatINR(original);
    origEl.style.display = "inline";
    discBadge.textContent = `${pct}% OFF`;
    discBadge.style.display = "inline-block";
  } else {
    origEl.style.display = "none";
    discBadge.style.display = "none";
  }

  // Stock banner & buttons
  const stock = Number(product.stock || 0);
  const stockBanner = document.getElementById("pdpStockBanner");
  const stockText = document.getElementById("pdpStockText");
  const addBtn = document.getElementById("addToCartBtn");
  const buyBtn = document.getElementById("buyNowBtn");

  if (stock <= 0) {
    stockBanner.classList.add("out-of-stock");
    stockText.textContent = "Currently Out of Stock";
    addBtn.disabled = true;
    buyBtn.disabled = true;
    addBtn.textContent = "OUT OF STOCK";
  } else if (stock <= 5) {
    stockBanner.classList.remove("out-of-stock");
    stockText.textContent = `Hurry! Only ${stock} left in stock — ready to ship.`;
  } else {
    stockBanner.classList.remove("out-of-stock");
    stockText.textContent = "In stock — Handcrafted & ready for express dispatch.";
  }

  // Colors / Shades
  const colorBlock = document.getElementById("pdpColorBlock");
  const swatchesWrap = document.getElementById("pdpSwatches");
  const colorNameEl = document.getElementById("pdpSelectedColorName");

  swatchesWrap.replaceChildren();
  if (colors.length > 0) {
    colorNameEl.textContent = selectedColor;
    colorBlock.style.display = "block";

    colors.forEach((c, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pdp-swatch-btn${c === selectedShade ? " active" : ""}`;
      btn.style.backgroundColor = c.hex || "#0f2a25";
      btn.title = c.name;
      btn.setAttribute("aria-label", `Select color ${c.name}`);

      btn.addEventListener("click", () => {
        selectedColor = c.name;
        selectedShade = c;
        colorNameEl.textContent = c.name;
        document
          .querySelectorAll(".pdp-swatch-btn")
          .forEach((s) => s.classList.toggle("active", s === btn));
        renderGallery(
          product,
          c.image || product.images?.[0] || product.image || "",
        );
      });
      swatchesWrap.appendChild(btn);
    });
  } else {
    colorBlock.style.display = "none";
  }

  // Default delivery estimate placeholder
  const defaultEst = document.getElementById("pincodeResult");
  if (defaultEst) {
    defaultEst.textContent = `Get this by ${formatEstimatedRange()} (Estimated).`;
  }

  syncWishlistButton();
  renderProductTabs(product);

  document.getElementById("pdpStatusState").style.display = "none";
  document.getElementById("pdpHero").style.display = "grid";
}

function bindHeroActions() {
  document.getElementById("qtyMinus")?.addEventListener("click", () => {
    if (quantity > 1) {
      quantity -= 1;
      updateQtyDisplay();
    }
  });

  document.getElementById("qtyPlus")?.addEventListener("click", () => {
    const maxStock = Number(currentProduct?.stock || 0);
    if (maxStock > 0 && quantity >= maxStock) {
      showToast(`Only ${maxStock} items available in stock.`);
      return;
    }
    quantity += 1;
    updateQtyDisplay();
  });

  document
    .getElementById("pdpWishlistBtn")
    ?.addEventListener("click", toggleProductWishlist);

  document.getElementById("pdpShareBtn")?.addEventListener("click", async () => {
    const shareUrl = window.location.href;
    const shareTitle = currentProduct?.name || "Bella Seven Jewellery";
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url: shareUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Product link copied to clipboard!");
      }
    } catch {
      showToast("Ready to share product link.");
    }
  });

  document
    .getElementById("addToCartBtn")
    ?.addEventListener("click", () => addCurrentProductToCart(false));

  document
    .getElementById("buyNowBtn")
    ?.addEventListener("click", () => addCurrentProductToCart(true));

  document
    .getElementById("checkPincodeBtn")
    ?.addEventListener("click", handleCheckPincode);

  document
    .getElementById("pincodeInput")
    ?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleCheckPincode();
      }
    });

  // Lightbox bindings
  document.getElementById("pdpZoomBtn")?.addEventListener("click", openLightbox);
  document.getElementById("pdpMainImg")?.addEventListener("click", openLightbox);
  document
    .getElementById("lightboxClose")
    ?.addEventListener("click", closeLightbox);
  document
    .getElementById("lightboxPrev")
    ?.addEventListener("click", () => setActiveImage(activeImageIndex - 1));
  document
    .getElementById("lightboxNext")
    ?.addEventListener("click", () => setActiveImage(activeImageIndex + 1));
  document.getElementById("pdpLightbox")?.addEventListener("click", (e) => {
    if (e.target.id === "pdpLightbox") closeLightbox();
  });
}

function syncTopHeaderOffset() {
  const nav = document.querySelector(".navbar");
  const offerBar = document.getElementById("homepageOfferBar");
  const mainEl = document.getElementById("pdpMain");
  if (!mainEl || !nav) return;

  const navHeight = nav.getBoundingClientRect().height || 108;
  const offerVisible =
    offerBar && window.getComputedStyle(offerBar).display !== "none";
  const offerHeight = offerVisible
    ? offerBar.getBoundingClientRect().height || 38
    : 0;

  mainEl.style.paddingTop = `${Math.round(navHeight + offerHeight + 24)}px`;
}

async function initProductDetailPage() {
  initSidebarAuth();
  updateStoreCounts();
  bindHeroActions();
  bindReviewForm();
  syncTopHeaderOffset();

  const offerBar = document.getElementById("homepageOfferBar");
  if (offerBar && typeof MutationObserver !== "undefined") {
    new MutationObserver(syncTopHeaderOffset).observe(offerBar, {
      attributes: true,
      attributeFilter: ["style", "class"],
    });
  }
  window.addEventListener("resize", syncTopHeaderOffset);

  const statusEl = document.getElementById("pdpStatusState");

  if (!productId) {
    statusEl.textContent = "Product ID not found in URL.";
    return;
  }

  try {
    const res = await fetch(
      `/api/products/single/${encodeURIComponent(productId)}`,
    );
    const product = await res.json();

    if (!res.ok || !product?._id) {
      statusEl.textContent =
        product?.message || "Product not found or has been removed.";
      return;
    }

    renderProductDetails(product);
    await Promise.all([
      loadRelatedProducts(product),
      loadReviewsAndEligibility(),
    ]);
  } catch (err) {
    console.error("Load product detail error:", err);
    statusEl.textContent = "Failed to load product details. Please refresh.";
  }
}

initProductDetailPage();
