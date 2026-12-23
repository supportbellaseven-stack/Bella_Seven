let categoryProducts = [];
let allActiveCategories = [];
let currentCategory = null;

function getSellingPrice(product) {
  const originalPrice = Number(product.price);
  const discountPrice = Number(product.discountPrice);

  if (
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice !== "" &&
    Number.isFinite(discountPrice) &&
    discountPrice > 0 &&
    discountPrice < originalPrice
  ) {
    return discountPrice;
  }

  return originalPrice;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

// =========================
// SIDEBAR MENU & AUTH (matches homepage)
// =========================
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
  window.location.reload();
}

function initSidebarAuth() {
  const user = JSON.parse(localStorage.getItem("user"));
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

// =========================
// CART & WISHLIST COUNTS (floating + sidebar, NOT header)
// =========================
function updateStoreCounts() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];

  const totalQty = cart.reduce(
    (sum, item) => sum + Number(item.qty || item.quantity || 1),
    0
  );

  const floatingCartCount = document.getElementById("cartCount");
  if (floatingCartCount) {
    floatingCartCount.textContent = totalQty;
  }

  const sidebarCartBadge = document.getElementById("cartBadge");
  if (sidebarCartBadge) {
    sidebarCartBadge.textContent = totalQty;
  }

  const sidebarWishlistBadge = document.getElementById("wishlistBadge");
  if (sidebarWishlistBadge) {
    sidebarWishlistBadge.textContent = wishlist.length;
  }

  const floatingWishlistCount = document.getElementById("wishlistCount");
  if (floatingWishlistCount) {
    floatingWishlistCount.textContent = wishlist.length;
  }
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

function renderSidebarCategories(categories, activeSlug) {
  const sidebarLinks = document.getElementById("sidebarCategoryLinks");
  if (!sidebarLinks) return;

  sidebarLinks.replaceChildren();
  categories.forEach((cat) => {
    const slug = cat.slug || cat.name.toLowerCase();
    const gSlug = (cat.groupSlug || (cat.isAccessory ? "accessories" : "")).toLowerCase();
    const link = document.createElement("a");
    link.href = `/category.html?cat=${encodeURIComponent(slug)}${
      gSlug ? `&group=${encodeURIComponent(gSlug)}` : ""
    }`;
    link.className = `sidebar-cat-link${slug === activeSlug ? " active" : ""}`;
    link.textContent = cat.name;
    sidebarLinks.appendChild(link);
  });
}

function getFilteredAndSortedProducts() {
  const keyword = (
    document.getElementById("categorySearchInput")?.value || ""
  )
    .trim()
    .toLowerCase();
  const priceRange =
    document.querySelector('input[name="priceRange"]:checked')?.value || "all";
  const bestOnly = document.getElementById("filterBestSeller")?.checked;
  const newOnly = document.getElementById("filterNewArrival")?.checked;
  const saleOnly = document.getElementById("filterOnSale")?.checked;
  const inStockOnly = document.getElementById("filterInStock")?.checked;
  const sortBy = document.getElementById("sortSelect")?.value || "featured";

  let list = categoryProducts.filter((p) => {
    const sellingPrice = getSellingPrice(p);
    const originalPrice = Number(p.price);

    if (keyword && !(p.name || "").toLowerCase().includes(keyword)) {
      return false;
    }

    if (priceRange === "0-1000" && sellingPrice >= 1000) return false;
    if (
      priceRange === "1000-2500" &&
      (sellingPrice < 1000 || sellingPrice > 2500)
    )
      return false;
    if (
      priceRange === "2500-5000" &&
      (sellingPrice < 2500 || sellingPrice > 5000)
    )
      return false;
    if (priceRange === "5000-up" && sellingPrice <= 5000) return false;

    const isProductOnSale =
      typeof p.isOnSale === "boolean"
        ? p.isOnSale
        : sellingPrice < originalPrice;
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
  } else if (sortBy === "name-asc") {
    list = [...list].sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""))
    );
  } else if (sortBy === "newest") {
    list = [...list].sort(
      (a, b) =>
        Number(b.isNewArrival === true) - Number(a.isNewArrival === true)
    );
  }

  return list;
}

function renderProducts() {
  const grid = document.getElementById("categoryProductGrid");
  const countEl = document.getElementById("productsCountText");
  const mobileCountEl = document.getElementById("mobileProductCount");
  if (!grid) return;

  const products = getFilteredAndSortedProducts();
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
  const label = `${products.length} ${products.length === 1 ? "product" : "products"}`;

  if (countEl) countEl.textContent = label;
  if (mobileCountEl) mobileCountEl.textContent = label;

  grid.replaceChildren();

  if (products.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-products-box";

    const h3 = document.createElement("h3");
    h3.textContent = "No Jewellery Found 💎";

    const p = document.createElement("p");
    p.textContent =
      "Try clearing filters or check back soon for new arrivals in this collection.";

    empty.append(h3, p);
    grid.appendChild(empty);
    return;
  }

  products.forEach((p) => {
    if (window.BellaProductCard && typeof window.BellaProductCard.create === "function") {
      const card = window.BellaProductCard.create(p, {
        onAddToCart: addToCart,
        onToggleWishlist: toggleWishlist,
      });
      grid.appendChild(card);
      return;
    }

    const card = document.createElement("article");
    card.className = "cat-prod-card";
    card.textContent = p.name || "Jewellery product";
    grid.appendChild(card);
  });
}

function bindFilterEvents() {
  document.querySelectorAll(".filter-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.closest(".filter-group")?.classList.toggle("open");
    });
  });

  document
    .getElementById("mobileFilterToggle")
    ?.addEventListener("click", () => {
      document.getElementById("filtersSidebar")?.classList.toggle("open");
    });

  document
    .getElementById("categorySearchInput")
    ?.addEventListener("input", renderProducts);

  document.querySelectorAll('input[name="priceRange"]').forEach((radio) => {
    radio.addEventListener("change", renderProducts);
  });

  [
    "filterBestSeller",
    "filterNewArrival",
    "filterOnSale",
    "filterInStock",
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", renderProducts);
  });

  document
    .getElementById("sortSelect")
    ?.addEventListener("change", renderProducts);

  document
    .getElementById("clearFiltersBtn")
    ?.addEventListener("click", () => {
      const search = document.getElementById("categorySearchInput");
      if (search) search.value = "";
      const allRadio = document.querySelector(
        'input[name="priceRange"][value="all"]'
      );
      if (allRadio) allRadio.checked = true;
      [
        "filterBestSeller",
        "filterNewArrival",
        "filterOnSale",
        "filterInStock",
      ].forEach((id) => {
        const cb = document.getElementById(id);
        if (cb) cb.checked = false;
      });
      const sortEl = document.getElementById("sortSelect");
      if (sortEl) sortEl.value = "featured";
      renderProducts();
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

async function fetchCategoryDataWithFallback(slugLower, groupSlug) {
  const url = `/api/categories/detail/${encodeURIComponent(slugLower)}${
    groupSlug ? `?group=${encodeURIComponent(groupSlug)}` : ""
  }`;
  const res = await fetch(url);
  const contentType = res.headers.get("content-type") || "";

  if (res.ok && contentType.includes("application/json")) {
    const data = await res.json();
    if (data && data.success) {
      return data;
    }
  }

  const [catRes, prodRes] = await Promise.all([
    fetch("/api/categories"),
    fetch("/api/products"),
  ]);

  const catJson = await catRes.json();
  const prodJson = await prodRes.json();
  const normalCats = catJson.categories || [];
  const groupsList = Array.isArray(catJson.groups) ? catJson.groups : [];
  const groupObj = groupSlug
    ? groupsList.find((g) => g.slug === groupSlug)
    : null;
  const pool = groupSlug
    ? groupObj?.categories ||
      (groupSlug === "accessories" ? catJson.accessoryCategories || [] : [])
    : normalCats;
  const allProds = Array.isArray(prodJson) ? prodJson : [];
  const stripped = slugLower
    .replace(/^accessory-/, "")
    .replace(/^group-[^-]+-/, "");

  const matchedCat =
    pool.find(
      (c) =>
        (c.slug || c.name || "").toLowerCase() === slugLower ||
        (c.name || "").toLowerCase() === stripped
    ) || {
      name: stripped
        .split(" ")
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" "),
      slug: groupSlug
        ? groupSlug === "accessories"
          ? `accessory-${stripped}`
          : `group-${groupSlug}-${stripped}`
        : stripped,
      image: "/images/image/no-image.png",
      bannerImage: "",
      groupSlug,
      isAccessory: groupSlug === "accessories",
    };

  const wantGroup = (
    matchedCat.groupSlug || (matchedCat.isAccessory ? "accessories" : "")
  ).toLowerCase();
  const products = allProds.filter((p) => {
    const pGroup = (
      p.groupSlug || (p.isAccessory ? "accessories" : "")
    ).toLowerCase();
    return (
      (p.category || "").toLowerCase() === matchedCat.name.toLowerCase() &&
      pGroup === wantGroup
    );
  });

  return {
    success: true,
    category: matchedCat,
    products,
    categories: pool,
  };
}

async function initCategoryPage() {
  initSidebarAuth();
  updateStoreCounts();
  bindFilterEvents();

  const params = new URLSearchParams(window.location.search);
  const rawCat = (params.get("cat") || params.get("category") || "").trim();
  let groupParam = (
    params.get("group") || (params.get("acc") === "1" ? "accessories" : "")
  )
    .trim()
    .toLowerCase();
  if (!groupParam && rawCat.toLowerCase().startsWith("accessory-")) {
    groupParam = "accessories";
  }

  if (!rawCat) {
    window.location.href = "/";
    return;
  }

  try {
    const data = await fetchCategoryDataWithFallback(
      rawCat.toLowerCase(),
      groupParam
    );

    currentCategory = data.category;
    categoryProducts = data.products || [];
    allActiveCategories = data.categories || [];

    const title = currentCategory.name || rawCat;
    const bannerUrl =
      currentCategory.bannerImage ||
      currentCategory.image ||
      "/images/image/no-image.png";

    document.title = `${title} | Bella Seven Jewellery`;
    document.getElementById("categoryTitle").textContent = title;
    document.getElementById("breadcrumbCategory").textContent = title;
    document.getElementById("categoryBannerImg").src = bannerUrl;
    document.getElementById("categoryBannerImg").alt = title;

    renderSidebarCategories(
      allActiveCategories,
      currentCategory.slug || title.toLowerCase()
    );
    renderProducts();
  } catch (err) {
    console.error("Category detail load error:", err);
    document.getElementById("productsCountText").textContent =
      "Unable to load category products.";
  }
}

initCategoryPage();
