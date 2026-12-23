let shopProducts = [];
let shopCategories = [];
let selectedCategory = "all";
let currentGroupInfo = null;
const catalogGroupSlug = (
  window.BELLA_CATALOG_GROUP ||
  new URLSearchParams(window.location.search).get("group") ||
  (window.location.pathname.toLowerCase().includes("accessories.html")
    ? "accessories"
    : "")
)
  .trim()
  .toLowerCase();

function getProductGroupSlug(p) {
  if (!p) return "";
  const explicit = String(p.groupSlug || "").trim().toLowerCase();
  if (explicit) return explicit;
  return p.isAccessory === true ? "accessories" : "";
}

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

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

// SIDEBAR & AUTH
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
    0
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

function addToCart(product) {
  if (typeof window.requireCustomerLogin === "function" && !window.requireCustomerLogin()) {
    return;
  }
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const shadeName = (product.selectedColor || "").trim();
  const existing = cart.find(
    (i) => i._id === product._id && (i.selectedColor || "") === shadeName
  );
  const sellingPrice = getSellingPrice(product);

  if (Number(product.stock) <= 0) {
    showToast("Product is out of stock ❌");
    return;
  }

  if (existing) {
    if (existing.qty >= product.stock) {
      showToast(`Only ${product.stock} items available in stock ⚠️`);
      return;
    }
    existing.price = sellingPrice;
    existing.originalPrice = Number(product.price);
    if (shadeName) existing.selectedColor = shadeName;
    existing.qty += 1;
  } else {
    cart.push({
      _id: product._id,
      name: product.name,
      price: sellingPrice,
      originalPrice: Number(product.price),
      image: product.images?.[0] || product.image || "",
      selectedColor: shadeName,
      qty: 1,
    });
  }

  localStorage.setItem("cart", JSON.stringify(cart));
  updateStoreCounts();
  showToast(`${product.name}${shadeName ? ` (${shadeName})` : ""} added to cart 🛒`);
}

function toggleWishlist(btn, product) {
  if (typeof window.requireCustomerLogin === "function" && !window.requireCustomerLogin()) {
    return;
  }
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
  const idx = wishlist.findIndex((item) => item._id === product._id);

  if (idx !== -1) {
    wishlist.splice(idx, 1);
    btn.classList.remove("active");
    btn.textContent = "♡";
    showToast("Removed from wishlist");
  } else {
    wishlist.push(product);
    btn.classList.add("active");
    btn.textContent = "♥";
    showToast("Added to wishlist ❤️");
  }

  localStorage.setItem("wishlist", JSON.stringify(wishlist));
  updateStoreCounts();
}

function getCategoryFilterKey(cat) {
  return String(cat?.name || "").trim().toLowerCase();
}

function getProductFilterKey(product) {
  return String(product?.category || "").trim().toLowerCase();
}

function setCategorySelection(catKey) {
  selectedCategory = (catKey || "all").toLowerCase();

  document.querySelectorAll(".shop-cat-pill").forEach((pill) => {
    pill.classList.toggle(
      "active",
      (pill.dataset.cat || "all").toLowerCase() === selectedCategory
    );
  });

  document.querySelectorAll('input[name="shopCat"]').forEach((radio) => {
    radio.checked = radio.value.toLowerCase() === selectedCategory;
  });

  renderShopProducts();
}

function renderCategoryControls() {
  const pillsWrap = document.getElementById("shopCatPills");
  const radiosWrap = document.getElementById("sidebarCategoryRadios");

  if (pillsWrap) {
    pillsWrap.replaceChildren();

    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = `shop-cat-pill all-pill${selectedCategory === "all" ? " active" : ""}`;
    allBtn.dataset.cat = "all";
    allBtn.textContent = catalogGroupSlug
      ? `All ${currentGroupInfo?.name || "Collection"}`
      : "All Jewellery";
    allBtn.addEventListener("click", () => setCategorySelection("all"));
    pillsWrap.appendChild(allBtn);

    shopCategories.forEach((cat) => {
      const key = getCategoryFilterKey(cat);
      const labelText = cat.name;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `shop-cat-pill${selectedCategory === key ? " active" : ""}`;
      btn.dataset.cat = key;

      const img = document.createElement("img");
      img.src = cat.image || "/images/image/no-image.png";
      img.alt = labelText;

      const span = document.createElement("span");
      span.textContent = labelText;

      btn.append(img, span);
      btn.addEventListener("click", () => setCategorySelection(key));
      pillsWrap.appendChild(btn);
    });
  }

  if (radiosWrap) {
    radiosWrap.replaceChildren();

    const addRadio = (value, labelText) => {
      const label = document.createElement("label");
      label.className = "shop-option";

      const input = document.createElement("input");
      input.type = "radio";
      input.name = "shopCat";
      input.value = value;
      input.checked = selectedCategory === value.toLowerCase();
      input.addEventListener("change", () => setCategorySelection(value));

      const span = document.createElement("span");
      span.textContent = labelText;

      label.append(input, span);
      radiosWrap.appendChild(label);
    };

    addRadio(
      "all",
      catalogGroupSlug
        ? `All ${currentGroupInfo?.name || "Collection"}`
        : "All Categories"
    );
    shopCategories.forEach((cat) => {
      addRadio(getCategoryFilterKey(cat), cat.name);
    });
  }
}

function getFilteredAndSorted() {
  const keyword = (document.getElementById("shopSearchInput")?.value || "")
    .trim()
    .toLowerCase();
  const priceRange =
    document.querySelector('input[name="shopPrice"]:checked')?.value || "all";
  const bestOnly = document.getElementById("shopBestSeller")?.checked;
  const newOnly = document.getElementById("shopNewArrival")?.checked;
  const saleOnly = document.getElementById("shopOnSale")?.checked;
  const inStockOnly = document.getElementById("shopInStock")?.checked;
  const sortBy = document.getElementById("shopSortSelect")?.value || "featured";

  let list = shopProducts.filter((p) => {
    const selling = getSellingPrice(p);
    const original = Number(p.price);

    if (
      selectedCategory !== "all" &&
      getProductFilterKey(p) !== selectedCategory
    ) {
      return false;
    }

    if (
      keyword &&
      !(p.name || "").toLowerCase().includes(keyword) &&
      !(p.category || "").toLowerCase().includes(keyword)
    ) {
      return false;
    }

    if (priceRange === "0-1000" && selling >= 1000) return false;
    if (priceRange === "1000-2500" && (selling < 1000 || selling > 2500))
      return false;
    if (priceRange === "2500-5000" && (selling < 2500 || selling > 5000))
      return false;
    if (priceRange === "5000-up" && selling <= 5000) return false;

    const isProductOnSale =
      typeof p.isOnSale === "boolean" ? p.isOnSale : selling < original;
    if (bestOnly && !p.isBestSeller) return false;
    if (newOnly && !p.isNewArrival) return false;
    if (saleOnly && !isProductOnSale) return false;
    if (inStockOnly && Number(p.stock) <= 0) return false;

    return true;
  });

  if (sortBy === "price-asc") {
    list = [...list].sort((a, b) => getSellingPrice(a) - getSellingPrice(b));
  } else if (sortBy === "price-desc") {
    list = [...list].sort((a, b) => getSellingPrice(b) - getSellingPrice(a));
  } else if (sortBy === "discount-desc") {
    list = [...list].sort((a, b) => {
      const da = Math.max(0, Number(a.price) - getSellingPrice(a));
      const db = Math.max(0, Number(b.price) - getSellingPrice(b));
      return db - da;
    });
  } else if (sortBy === "name-asc") {
    list = [...list].sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""))
    );
  } else if (sortBy === "newest") {
    list = [...list].sort(
      (a, b) => Number(b.isNewArrival === true) - Number(a.isNewArrival === true)
    );
  }

  return list;
}

function renderActiveChips() {
  const chipsWrap = document.getElementById("shopActiveChips");
  if (!chipsWrap) return;
  chipsWrap.replaceChildren();

  const addChip = (label, onRemove) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "shop-chip";
    btn.textContent = `${label} ×`;
    btn.addEventListener("click", onRemove);
    chipsWrap.appendChild(btn);
  };

  if (selectedCategory !== "all") {
    addChip(`Category: ${selectedCategory}`, () => setCategorySelection("all"));
  }

  const searchVal = (document.getElementById("shopSearchInput")?.value || "").trim();
  if (searchVal) {
    addChip(`"${searchVal}"`, () => {
      document.getElementById("shopSearchInput").value = "";
      renderShopProducts();
    });
  }

  const priceVal =
    document.querySelector('input[name="shopPrice"]:checked')?.value || "all";
  if (priceVal !== "all") {
    addChip(`Price: ${priceVal}`, () => {
      document.querySelector('input[name="shopPrice"][value="all"]').checked = true;
      renderShopProducts();
    });
  }

  if (document.getElementById("shopBestSeller")?.checked) {
    addChip("Best Sellers", () => {
      document.getElementById("shopBestSeller").checked = false;
      renderShopProducts();
    });
  }

  if (document.getElementById("shopNewArrival")?.checked) {
    addChip("New Arrivals", () => {
      document.getElementById("shopNewArrival").checked = false;
      renderShopProducts();
    });
  }

  if (document.getElementById("shopOnSale")?.checked) {
    addChip("On Sale", () => {
      document.getElementById("shopOnSale").checked = false;
      renderShopProducts();
    });
  }

  if (document.getElementById("shopInStock")?.checked) {
    addChip("In Stock", () => {
      document.getElementById("shopInStock").checked = false;
      renderShopProducts();
    });
  }
}

function renderShopProducts() {
  const grid = document.getElementById("shopProductGrid");
  const countEl = document.getElementById("shopCountText");
  const mobileCountEl = document.getElementById("shopMobileCount");
  if (!grid) return;

  renderActiveChips();

  const list = getFilteredAndSorted();
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
  const countLabel = `Showing ${list.length} of ${shopProducts.length} ${shopProducts.length === 1 ? "creation" : "creations"}`;

  if (countEl) countEl.textContent = countLabel;
  if (mobileCountEl) mobileCountEl.textContent = `${list.length} products`;

  grid.replaceChildren();

  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "shop-empty-state";

    const h3 = document.createElement("h3");
    h3.textContent = "No Matching Jewellery Found 💎";

    const p = document.createElement("p");
    p.textContent = "Try resetting filters or exploring another category.";

    empty.append(h3, p);
    grid.appendChild(empty);
    return;
  }

  list.forEach((p) => {
    if (window.BellaProductCard && typeof window.BellaProductCard.create === "function") {
      const card = window.BellaProductCard.create(p, {
        onAddToCart: addToCart,
        onToggleWishlist: toggleWishlist,
      });
      grid.appendChild(card);
      return;
    }

    const card = document.createElement("article");
    card.className = "shop-prod-card";
    card.textContent = p.name || "Jewellery";
    grid.appendChild(card);
  });
}

function bindEvents() {
  document.querySelectorAll(".shop-filter-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.closest(".shop-filter-group")?.classList.toggle("open");
    });
  });

  document
    .getElementById("shopMobileFilterBtn")
    ?.addEventListener("click", () => {
      document.getElementById("shopFiltersSidebar")?.classList.toggle("open");
    });

  document
    .getElementById("shopSearchInput")
    ?.addEventListener("input", renderShopProducts);

  document.querySelectorAll('input[name="shopPrice"]').forEach((r) => {
    r.addEventListener("change", renderShopProducts);
  });

  ["shopBestSeller", "shopNewArrival", "shopOnSale", "shopInStock"].forEach(
    (id) => {
      document.getElementById(id)?.addEventListener("change", renderShopProducts);
    }
  );

  document
    .getElementById("shopSortSelect")
    ?.addEventListener("change", renderShopProducts);

  document
    .getElementById("clearAllFilters")
    ?.addEventListener("click", () => {
      const searchEl = document.getElementById("shopSearchInput");
      if (searchEl) searchEl.value = "";
      const allPrice = document.querySelector(
        'input[name="shopPrice"][value="all"]'
      );
      if (allPrice) allPrice.checked = true;
      [
        "shopBestSeller",
        "shopNewArrival",
        "shopOnSale",
        "shopInStock",
      ].forEach((id) => {
        const cb = document.getElementById(id);
        if (cb) cb.checked = false;
      });
      const sortEl = document.getElementById("shopSortSelect");
      if (sortEl) sortEl.value = "featured";
      setCategorySelection("all");
    });
}

async function subscribeNewsletter() {
  const emailInput = document.getElementById("newsletterEmail");
  const email = (emailInput?.value || "").trim();

  if (!email || !email.includes("@")) {
    showToast("Please enter a valid email address");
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

async function loadShopPromoBanners() {
  const section = document.getElementById("promoBannerSection");
  const list = document.getElementById("promoBannerList");
  const stripWrap = document.querySelector(".shop-cat-strip-wrap");
  if (!section || !list) return;

  try {
    const bannerEndpoint = catalogGroupSlug
      ? `/api/banners?placement=${encodeURIComponent(catalogGroupSlug)}`
      : "/api/banners";
    const res = await fetch(bannerEndpoint);
    const data = await res.json();
    const banners = data.banners || [];

    if (banners.length === 0) {
      section.style.display = "none";
      stripWrap?.classList.add("no-banner-offset");
      return;
    }

    stripWrap?.classList.remove("no-banner-offset");
    list.replaceChildren();

    banners.forEach((b) => {
      const slide = document.createElement("div");
      slide.className = "swiper-slide promo-banner-slide";

      if (b.link) {
        slide.classList.add("is-clickable");
        slide.addEventListener("click", (e) => {
          if (e.target.closest("a")) return;
          window.location.href = b.link;
        });
      }

      const img = document.createElement("img");
      img.src = b.image;
      img.alt = b.title || "Bella Seven Collection Banner";
      img.className = "promo-banner-img";
      slide.appendChild(img);

      if (b.title || b.subtitle || b.buttonText) {
        const overlay = document.createElement("div");
        overlay.className = "promo-banner-overlay";

        const content = document.createElement("div");
        content.className = "promo-banner-content";

        if (b.title) {
          const h2 = document.createElement("h2");
          h2.textContent = b.title;
          content.appendChild(h2);
        }

        if (b.subtitle) {
          const p = document.createElement("p");
          p.textContent = b.subtitle;
          content.appendChild(p);
        }

        if (b.buttonText) {
          const btn = document.createElement("a");
          btn.className = "promo-banner-btn";
          btn.href = b.link || "#shopProductGrid";
          btn.textContent = b.buttonText;
          content.appendChild(btn);
        }

        slide.append(overlay, content);
      }

      list.appendChild(slide);
    });

    section.style.display = "block";

    if (typeof Swiper !== "undefined") {
      const shopBannerSwiper = new Swiper(".promoBannerSwiper", {
        loop: banners.length > 1,
        autoHeight: true,
        speed: 900,
        autoplay:
          banners.length > 1
            ? {
                delay: 3800,
                disableOnInteraction: false,
              }
            : false,
        pagination: {
          el: ".promoBannerSwiper .swiper-pagination",
          clickable: true,
        },
      });

      list.querySelectorAll("img").forEach((imgEl) => {
        if (!imgEl.complete) {
          imgEl.addEventListener("load", () => {
            shopBannerSwiper.updateAutoHeight(0);
          }, { once: true });
        }
      });
    }
  } catch (err) {
    console.error("Failed to load shop promo banners:", err);
    section.style.display = "none";
    stripWrap?.classList.add("no-banner-offset");
  }
}

async function initShopPage() {
  initSidebarAuth();
  updateStoreCounts();
  bindEvents();
  loadShopPromoBanners();

  const params = new URLSearchParams(window.location.search);
  const initialCat = (params.get("cat") || params.get("category") || "").trim();
  if (initialCat) {
    selectedCategory = initialCat.toLowerCase();
  }

  try {
    const [prodRes, catRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/categories"),
    ]);

    const prodJson = await prodRes.json();
    const catJson = await catRes.json();

    const rawProducts = Array.isArray(prodJson) ? prodJson : [];
    const groupsList = Array.isArray(catJson.groups) ? catJson.groups : [];

    if (catalogGroupSlug) {
      currentGroupInfo =
        groupsList.find((g) => g.slug === catalogGroupSlug) || {
          name: catalogGroupSlug
            .split("-")
            .filter(Boolean)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" "),
          slug: catalogGroupSlug,
          categories:
            catalogGroupSlug === "accessories" &&
            Array.isArray(catJson.accessoryCategories)
              ? catJson.accessoryCategories
              : [],
        };

      document.title = `${currentGroupInfo.name} | Bella Seven`;
      const searchInputEl = document.getElementById("shopSearchInput");
      if (searchInputEl) {
        searchInputEl.placeholder = `Search ${currentGroupInfo.name}...`;
      }

      shopProducts = rawProducts.filter(
        (p) => getProductGroupSlug(p) === catalogGroupSlug
      );
      shopCategories = Array.isArray(currentGroupInfo.categories)
        ? currentGroupInfo.categories
        : [];
    } else {
      const excludedSlugs = new Set(
        groupsList
          .filter((g) => g && g.excludeFromShop !== false)
          .map((g) => String(g.slug || "").toLowerCase())
          .filter(Boolean)
      );
      if (excludedSlugs.size === 0) {
        excludedSlugs.add("accessories");
      }

      shopProducts = rawProducts.filter(
        (p) => !excludedSlugs.has(getProductGroupSlug(p))
      );
      shopCategories = Array.isArray(catJson.categories)
        ? catJson.categories
        : [];
    }

    if (selectedCategory !== "all") {
      const cleanRaw = selectedCategory
        .replace(/^accessory-/, "")
        .replace(/^group-[^-]+-/, "");
      const matched = shopCategories.find((c) => {
        const cSlug = String(c.slug || "").toLowerCase();
        const cName = String(c.name || "").toLowerCase();
        return cSlug === selectedCategory || cName === cleanRaw;
      });
      selectedCategory = matched ? getCategoryFilterKey(matched) : cleanRaw;
    }

    window.allProducts = shopProducts;

    const totalBadge = document.getElementById("shopTotalBadge");
    if (totalBadge) {
      totalBadge.textContent = catalogGroupSlug
        ? `✦ ${shopProducts.length} ${currentGroupInfo?.name || "Items"}`
        : `✦ ${shopProducts.length} Luxury Pieces`;
    }

    renderCategoryControls();
    renderShopProducts();
  } catch (err) {
    console.error("Shop load error:", err);
    const countEl = document.getElementById("shopCountText");
    if (countEl) countEl.textContent = "Unable to load products.";
  }
}

initShopPage();

