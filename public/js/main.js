let allProducts = [];
let cart = JSON.parse(localStorage.getItem("cart")) || [];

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

function createProductCard(p) {
  if (window.BellaProductCard && typeof window.BellaProductCard.create === "function") {
    return window.BellaProductCard.create(p, {
      onAddToCart: addToCart,
      onToggleWishlist: toggleWishlist,
    });
  }

  const card = document.createElement("div");
  card.className = "card";
  card.textContent = p.name || "Bella Seven";
  return card;
}

function showProducts(products) {
  const productList = document.getElementById("productList");
  productList.innerHTML = "";

  if (products.length === 0) {
    productList.innerHTML = `

   <div class="no-product">

   <h2>No Jewellery Found 💎</h2>

   <p>Try another keyword.</p>

   </div>

   `;

    return;
  }

  products.forEach((p) => {
    const card = createProductCard(p); // 🔥 new reusable function
    productList.appendChild(card);
  });
}
function showProductsIn(containerId, products) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  if (products.length === 0) {
    container.innerHTML = "<p style='text-align:center'>No products found</p>";
    return;
  }

  products.forEach((p) => {
    const card = createProductCard(p);

    // ⭐ BEST SELLER SWIPER
    if (
      containerId === "bestSellerList" ||
      containerId === "newArrivalList" ||
      containerId === "accessoriesList"
    ) {
      const slide = document.createElement("div");

      slide.className = "swiper-slide";

      slide.appendChild(card);

      container.appendChild(slide);
    } else {
      container.appendChild(card);
    }
  });
}

let homepageGroups = [];

function getProductGroupSlug(product) {
  if (!product) return "";
  const explicit = String(product.groupSlug || "").trim().toLowerCase();
  if (explicit) return explicit;
  return product.isAccessory === true ? "accessories" : "";
}

function appendSwiperSlides(wrapperEl, products) {
  if (!wrapperEl) return;
  wrapperEl.replaceChildren();
  if (!products.length) {
    wrapperEl.innerHTML = "<p style='text-align:center'>No products found</p>";
    return;
  }
  products.forEach((p) => {
    const card = createProductCard(p);
    const slide = document.createElement("div");
    slide.className = "swiper-slide";
    slide.appendChild(card);
    wrapperEl.appendChild(slide);
  });
}

function initShowcaseSwiper(el, delayMs) {
  if (!el || typeof Swiper === "undefined") return;
  new Swiper(el, {
    loop: false,
    speed: 1200,
    spaceBetween: 14,
    autoplay: {
      delay: delayMs,
      disableOnInteraction: false,
    },
    pagination: {
      el: el.querySelector(".swiper-pagination"),
      clickable: true,
    },
    breakpoints: {
      0: { slidesPerView: 1.45, spaceBetween: 12 },
      460: { slidesPerView: 2, spaceBetween: 14 },
      768: { slidesPerView: 3, spaceBetween: 18 },
      1024: { slidesPerView: 4, spaceBetween: 22 },
    },
  });
}

function renderDynamicHomepageGroups(groups, products) {
  const container = document.getElementById("dynamicGroupSections");
  if (!container) return;
  container.replaceChildren();

  const activeHomepageGroups = (Array.isArray(groups) ? groups : []).filter(
    (g) => g && g.active !== false && g.showOnHomepage !== false,
  );

  activeHomepageGroups.forEach((g, idx) => {
    const section = document.createElement("section");
    section.className = "products dynamic-group-section";
    section.id = `group-section-${g.slug}`;

    const heading = document.createElement("h2");
    heading.className = "section-title";
    heading.textContent = g.name;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "all-group-btn";
    btn.textContent = `All ${g.name}`;
    btn.addEventListener("click", () => {
      window.location.href = `/collection.html?group=${encodeURIComponent(g.slug)}`;
    });

    const swiperEl = document.createElement("div");
    swiperEl.className = "swiper dynamicGroupSwiper";

    const wrapper = document.createElement("div");
    wrapper.className = "swiper-wrapper";

    const pagination = document.createElement("div");
    pagination.className = "swiper-pagination";

    const groupProducts = products.filter(
      (p) => getProductGroupSlug(p) === g.slug,
    );
    appendSwiperSlides(wrapper, groupProducts);

    swiperEl.append(wrapper, pagination);
    section.append(heading, btn, swiperEl);
    container.appendChild(section);

    initShowcaseSwiper(swiperEl, 3400 + idx * 300);
  });
}

async function loadProducts() {
  let groupsList = [];
  try {
    const [prodRes, catRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/categories"),
    ]);
    const data = await prodRes.json();
    const catData = catRes.ok ? await catRes.json() : {};

    allProducts = Array.isArray(data) ? data : [];
    groupsList = Array.isArray(catData.groups) ? catData.groups : [];
    homepageGroups = groupsList;
    window.allProducts = allProducts;
    window.showProducts = showProducts;
  } catch (err) {
    console.error("Failed to load products:", err);
    allProducts = [];
    window.allProducts = [];
    window.showProducts = showProducts;
  }

  const excludedGroupSlugs = new Set(
    groupsList
      .filter((g) => g && g.excludeFromShop !== false)
      .map((g) => String(g.slug || "").toLowerCase())
      .filter(Boolean),
  );
  if (excludedGroupSlugs.size === 0) {
    excludedGroupSlugs.add("accessories");
  }

  const params = new URLSearchParams(window.location.search);
  const category = params.get("category");
  const searchParam = (params.get("search") || "").trim();

  const normalProducts = allProducts.filter(
    (p) => !excludedGroupSlugs.has(getProductGroupSlug(p)),
  );

  let filteredProducts = normalProducts;

  if (category) {
    filteredProducts = normalProducts.filter((p) =>
      (p.category || "").toLowerCase().includes(category.toLowerCase()),
    );
  } else if (searchParam) {
    const lower = searchParam.toLowerCase();
    filteredProducts = allProducts.filter(
      (p) =>
        (p.name || "").toLowerCase().includes(lower) ||
        (p.category || "").toLowerCase().includes(lower),
    );
    const pageSearch = document.getElementById("searchInput");
    if (pageSearch) pageSearch.value = searchParam;
    const headerSearch = document.getElementById("headerSearchInput");
    if (headerSearch) headerSearch.value = searchParam;
    document.getElementById("products-section")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  showProducts(filteredProducts);

  // ⭐ BEST SELLERS (Normal Jewellery)
  const best = normalProducts.filter((p) => p.isBestSeller === true);
  showProductsIn("bestSellerList", best);

  // ⭐ NEW ARRIVALS (Normal Jewellery)
  const newArr = normalProducts.filter((p) => p.isNewArrival === true);
  showProductsIn("newArrivalList", newArr);

  // ⭐ DYNAMIC HEADER GROUPS SECTIONS (Accessories, Collections, etc.)
  renderDynamicHomepageGroups(groupsList, allProducts);
}

function addToCart(product) {
  if (typeof window.requireCustomerLogin === "function" && !window.requireCustomerLogin()) {
    return;
  }
  if (!localStorage.getItem("userToken") || !localStorage.getItem("user")) {
    window.location.href = "/pages/login.html";
    return;
  }

  const shadeName = (product.selectedColor || "").trim();
  let existing = cart.find(
    (i) => i._id === product._id && (i.selectedColor || "") === shadeName,
  ); // ✅ FIX

  const sellingPrice = getSellingPrice(product);

  // ❌ If no stock
  if (Number(product.stock) <= 0) {
    alert("Product is out of stock ❌");
    return;
  }

  // ✅ If already in cart
  if (existing) {
    // ❌ Prevent exceeding stock
    if (existing.qty >= product.stock) {
      alert("Only " + product.stock + " items available in stock ⚠️");
      return;
    }

    existing.price = sellingPrice;
    existing.originalPrice = Number(product.price);
    if (shadeName) existing.selectedColor = shadeName;

    existing.qty += 1;
  } else {
    cart.push({
      _id: product._id, // ✅ FIX (MOST IMPORTANT)
      name: product.name,
      price: sellingPrice,
      originalPrice: Number(product.price),
      image: product.images?.[0] || product.image || "", // ✅ FIX IMAGE
      selectedColor: shadeName,
      qty: 1,
    });
  }

  localStorage.setItem("cart", JSON.stringify(cart));

  updateCartCount();

  showToast(product.name + " added to cart 🛒");
}

// ✅ CATEGORY FILTER
document.querySelectorAll("nav a[data-cat]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const cat = link.dataset.cat;

    if (cat === "all") {
      showProducts(allProducts);
    } else {
      const filtered = allProducts.filter(
        (p) => p.category.toLowerCase() === cat.toLowerCase(),
      );
      showProducts(filtered);
    }
    // 🔥 SCROLL FIX (IMPORTANT)
    const section = document.getElementById("products-section");
    if (section) {
      section.scrollIntoView({
        behavior: "smooth",
      });
    }
  });
});

function toggleWishlist(el, product) {
  if (typeof window.requireCustomerLogin === "function" && !window.requireCustomerLogin()) {
    return;
  }
  if (!localStorage.getItem("userToken") || !localStorage.getItem("user")) {
    window.location.href = "/pages/login.html";
    return;
  }

  let wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];

  const index = wishlist.findIndex((item) => item._id === product._id);

  if (index !== -1) {
    wishlist.splice(index, 1);
    el.classList.remove("active");
    el.innerText = "♡";
  } else {
    wishlist.push(product);
    el.classList.add("active");
    el.innerText = "♥";
  }

  localStorage.setItem("wishlist", JSON.stringify(wishlist));
  if (typeof window.syncStoreFloatingCounts === "function") {
    window.syncStoreFloatingCounts();
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");

  toast.innerText = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000); // ⏱ 3 sec
}

function showBestSellers() {
  const best = allProducts.filter((p) => p.isBestSeller === true);
  showProductsIn("bestSellerList", best);
}

function showNewArrivals() {
  const newArr = allProducts.filter((p) => p.isNewArrival === true);
  showProductsIn("newArrivalList", newArr);
}

async function loadCategories() {
  const container = document.getElementById("categoriesContainer");
  if (!container) return;

  try {
    const res = await fetch("/api/categories");
    const data = await res.json();
    const categories = data.categories || [];

    container.replaceChildren();

    const params = new URLSearchParams(window.location.search);
    const activeParam = (params.get("category") || "").trim().toLowerCase();

    categories.forEach((cat) => {
      const card = document.createElement("div");
      card.className = "cat-card";
      card.dataset.cat = cat.slug || cat.name.toLowerCase();

      if (activeParam && card.dataset.cat === activeParam) {
        card.classList.add("active");
      }

      const img = document.createElement("img");
      img.src = cat.image || "/images/image/no-image.png";
      img.alt = cat.name;

      const label = document.createElement("p");
      label.textContent = cat.name;

      card.append(img, label);
      container.appendChild(card);
    });
  } catch (err) {
    console.error("Failed to load categories:", err);
  }
}

async function loadPromoBanners() {
  const section = document.getElementById("promoBannerSection");
  const list = document.getElementById("promoBannerList");
  if (!section || !list) return;

  try {
    const res = await fetch("/api/banners");
    const data = await res.json();
    const banners = data.banners || [];

    if (banners.length === 0) {
      section.style.display = "none";
      return;
    }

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
          btn.href = b.link || "#best-sellers";
          btn.textContent = b.buttonText;
          content.appendChild(btn);
        }

        slide.append(overlay, content);
      }

      list.appendChild(slide);
    });

    section.style.display = "block";

    const bannerSwiper = new Swiper(".promoBannerSwiper", {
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
          bannerSwiper.updateAutoHeight(0);
        }, { once: true });
      }
    });
  } catch (err) {
    console.error("Failed to load promo banners:", err);
  }
}

function isSizeGuideImageUrl(url) {
  if (!url || typeof url !== "string") return false;
  const clean = url.trim();
  return (
    /\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(clean) ||
    /\/image\/upload\//i.test(clean) ||
    clean.startsWith("data:image/")
  );
}

function closeSizeGuideModal() {
  const overlay = document.getElementById("sizeGuideModalOverlay");
  if (!overlay) return;
  overlay.classList.remove("open");
  document.body.style.overflow = "";
}

function openSizeGuideModal(imageSrc, title) {
  let overlay = document.getElementById("sizeGuideModalOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "sizeGuideModalOverlay";
    overlay.className = "size-guide-modal-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", title || "Luxury Size Guide");
    overlay.innerHTML = `
      <div class="size-guide-modal-box">
        <button
          type="button"
          class="size-guide-modal-close"
          id="sizeGuideModalClose"
          aria-label="Close size guide"
        >&times;</button>
        <div class="size-guide-modal-img-wrap" id="sizeGuideModalImgWrap">
          <img class="size-guide-modal-img" id="sizeGuideModalImg" src="" alt="Size Guide" />
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const closeBtn = overlay.querySelector("#sizeGuideModalClose");
    const imgWrap = overlay.querySelector("#sizeGuideModalImgWrap");
    closeBtn.addEventListener("click", closeSizeGuideModal);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target === imgWrap) closeSizeGuideModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.classList.contains("open")) {
        closeSizeGuideModal();
      }
    });
  }

  const imgEl = overlay.querySelector("#sizeGuideModalImg");
  overlay.setAttribute("aria-label", title || "Luxury Size Guide");
  imgEl.src = imageSrc || "/images/image/no-image.png";
  imgEl.alt = title || "Luxury Size Guide";

  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}

async function loadSizeGuides() {
  const section = document.getElementById("luxurySizeGuideSection");
  const grid = document.getElementById("sizeGuideGrid");
  if (!section || !grid) return;

  try {
    const res = await fetch("/api/size-guides");
    const data = await res.json();
    const guides = data.guides || [];

    if (guides.length === 0) {
      section.style.display = "none";
      return;
    }

    section.style.display = "";
    grid.replaceChildren();

    guides.forEach((guide) => {
      const card = document.createElement("div");
      card.className = "guide-card";

      const imgWrap = document.createElement("div");
      imgWrap.className = "guide-image";

      const img = document.createElement("img");
      img.src = guide.image || "/images/image/no-image.png";
      img.alt = guide.title || "Size Guide";
      imgWrap.appendChild(img);

      const content = document.createElement("div");
      content.className = "guide-content";

      const h3 = document.createElement("h3");
      h3.textContent = guide.title;
      content.appendChild(h3);

      if (guide.description) {
        const p = document.createElement("p");
        p.textContent = guide.description;
        content.appendChild(p);
      }

      if (Array.isArray(guide.steps) && guide.steps.length > 0) {
        const ul = document.createElement("ul");
        guide.steps.forEach((step) => {
          const li = document.createElement("li");
          li.textContent = step;
          ul.appendChild(li);
        });
        content.appendChild(ul);
      }

      const targetUrl = (guide.buttonLink || "").trim() || guide.image || "";
      const opensImageModal =
        !guide.buttonLink ||
        isSizeGuideImageUrl(targetUrl) ||
        targetUrl === guide.image;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = guide.buttonText || "View Guide";

      if (opensImageModal && targetUrl) {
        btn.addEventListener("click", () => {
          openSizeGuideModal(targetUrl, guide.title);
        });
        imgWrap.style.cursor = "pointer";
        imgWrap.addEventListener("click", () => {
          openSizeGuideModal(guide.image || targetUrl, guide.title);
        });
        content.appendChild(btn);
      } else {
        const link = document.createElement("a");
        link.href = targetUrl || "#";
        link.target = "_blank";
        link.appendChild(btn);
        content.appendChild(link);
      }
      card.append(imgWrap, content);
      grid.appendChild(card);
    });

    const prevBtn = document.getElementById("guidePrevBtn");
    const nextBtn = document.getElementById("guideNextBtn");
    if (prevBtn && nextBtn) {
      const updateNavVisibility = () => {
        const canSlide = grid.scrollWidth > grid.clientWidth + 6;
        prevBtn.style.display = canSlide ? "inline-flex" : "none";
        nextBtn.style.display = canSlide ? "inline-flex" : "none";
      };
      const stepScroll = () => Math.max(260, Math.round(grid.clientWidth * 0.78));

      prevBtn.onclick = () => {
        if (grid.scrollLeft <= 6) {
          grid.scrollTo({ left: grid.scrollWidth, behavior: "smooth" });
        } else {
          grid.scrollBy({ left: -stepScroll(), behavior: "smooth" });
        }
      };
      nextBtn.onclick = () => {
        if (grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 8) {
          grid.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          grid.scrollBy({ left: stepScroll(), behavior: "smooth" });
        }
      };

      requestAnimationFrame(updateNavVisibility);
      if (!grid.dataset.resizeBound) {
        grid.dataset.resizeBound = "1";
        window.addEventListener("resize", updateNavVisibility);
      }
    }
  } catch (err) {
    console.error("Failed to load size guides:", err);
  }
}

let reelModalSwiperInstance = null;

function openReelModal(reel) {
  const overlay = document.getElementById("reelModalOverlay");
  const slidesWrap = document.getElementById("reelModalSlides");
  const eyebrowEl = document.getElementById("reelModalEyebrow");
  const titleEl = document.getElementById("reelModalTitle");
  const instaBtn = document.getElementById("reelModalInstaBtn");
  const productsWrap = document.getElementById("reelModalProducts");
  const prevBtn = document.getElementById("reelModalPrev");
  const nextBtn = document.getElementById("reelModalNext");

  if (!overlay || !slidesWrap) return;

  if (reelModalSwiperInstance) {
    reelModalSwiperInstance.destroy(true, true);
    reelModalSwiperInstance = null;
  }

  slidesWrap.replaceChildren();
  const mediaList = Array.isArray(reel.media) ? reel.media : [];

  mediaList.forEach((m) => {
    const slide = document.createElement("div");
    slide.className = "swiper-slide";

    if (m.type === "video") {
      const video = document.createElement("video");
      video.src = m.url;
      video.controls = true;
      video.autoplay = true;
      video.loop = true;
      video.playsInline = true;
      video.disablePictureInPicture = true;
      video.setAttribute("controlsList", "nodownload noplaybackrate");
      video.setAttribute("disablePictureInPicture", "");
      video.addEventListener("contextmenu", (e) => e.preventDefault());
      slide.appendChild(video);
    } else {
      const img = document.createElement("img");
      img.src = m.url || "/images/image/no-image.png";
      img.alt = reel.title || "Look photo";
      slide.appendChild(img);
    }

    slidesWrap.appendChild(slide);
  });

  if (prevBtn) prevBtn.style.display = mediaList.length > 1 ? "inline-flex" : "none";
  if (nextBtn) nextBtn.style.display = mediaList.length > 1 ? "inline-flex" : "none";

  if (eyebrowEl) eyebrowEl.textContent = reel.eyebrow || "SPOTTED ON";
  if (titleEl) titleEl.textContent = reel.title || "";

  if (instaBtn) {
    if (reel.instagramUrl) {
      instaBtn.href = reel.instagramUrl;
      instaBtn.style.display = "inline-flex";
    } else {
      instaBtn.style.display = "none";
    }
  }

  if (productsWrap) {
    productsWrap.replaceChildren();
    const linked = Array.isArray(reel.products) ? reel.products : [];

    if (linked.length === 0) {
      const empty = document.createElement("p");
      empty.className = "reel-modal-empty";
      empty.textContent = "No products linked for this look yet.";
      productsWrap.appendChild(empty);
    } else {
      linked.forEach((p) => {
        const row = document.createElement("div");
        row.className = "reel-linked-product";

        const img = document.createElement("img");
        img.src = p.images?.[0] || "/images/image/no-image.png";
        img.alt = p.name || "";

        const info = document.createElement("div");
        info.className = "reel-linked-info";

        const link = document.createElement("a");
        link.href = `/product-detail-page.html?id=${encodeURIComponent(p._id)}`;
        link.textContent = p.name;

        const price = document.createElement("span");
        price.textContent = `₹${getSellingPrice(p).toLocaleString("en-IN")}`;

        info.append(link, price);

        const cartBtn = document.createElement("button");
        cartBtn.type = "button";
        cartBtn.className = "reel-linked-cart-btn";
        if (Number(p.stock) <= 0) {
          cartBtn.disabled = true;
          cartBtn.textContent = "Sold Out";
        } else {
          cartBtn.textContent = "Add to Cart";
          cartBtn.addEventListener("click", () => addToCart(p));
        }

        row.append(img, info, cartBtn);
        productsWrap.appendChild(row);
      });
    }
  }

  overlay.classList.add("open");

  reelModalSwiperInstance = new Swiper(".reelModalSwiper", {
    loop: mediaList.length > 1,
    pagination: {
      el: ".reelModalSwiper .swiper-pagination",
      clickable: true,
    },
    navigation: {
      nextEl: "#reelModalNext",
      prevEl: "#reelModalPrev",
    },
  });
}

function closeReelModal() {
  const overlay = document.getElementById("reelModalOverlay");
  if (!overlay) return;
  overlay.querySelectorAll("video").forEach((v) => v.pause());
  overlay.classList.remove("open");
}

async function loadReels() {
  const section = document.getElementById("reelsSection");
  const list = document.getElementById("reelsList");
  if (!section || !list) return;

  try {
    const res = await fetch("/api/reels");
    const data = await res.json();
    const reels = data.reels || [];

    if (reels.length === 0) {
      section.style.display = "none";
      return;
    }

    list.replaceChildren();

    reels.forEach((reel) => {
      const slide = document.createElement("div");
      slide.className = "swiper-slide";

      const card = document.createElement("div");
      card.className = "reel-card";
      card.addEventListener("click", (e) => {
        if (e.target.closest(".reel-card-insta, .reel-mini-cart")) return;
        openReelModal(reel);
      });

      const mediaBox = document.createElement("div");
      mediaBox.className = "reel-card-media";

      const firstMedia = reel.media?.[0];
      if (firstMedia?.type === "video") {
        const video = document.createElement("video");
        video.src = firstMedia.url;
        video.muted = true;
        video.loop = true;
        video.autoplay = true;
        video.playsInline = true;
        video.disablePictureInPicture = true;
        video.setAttribute("controlsList", "nodownload");
        video.setAttribute("disablePictureInPicture", "");
        video.addEventListener("contextmenu", (e) => e.preventDefault());
        mediaBox.appendChild(video);
      } else {
        const img = document.createElement("img");
        img.src = firstMedia?.url || "/images/image/no-image.png";
        img.alt = reel.title || "Bella Seven Reel";
        mediaBox.appendChild(img);
      }

      const badge = document.createElement("span");
      badge.className = "reel-card-badge";
      badge.innerHTML =
        firstMedia?.type === "video"
          ? '<i class="fa-solid fa-play"></i> Reel'
          : `<i class="fa-regular fa-images"></i> 1/${reel.media?.length || 1}`;
      mediaBox.appendChild(badge);

      const grad = document.createElement("div");
      grad.className = "reel-card-gradient";
      mediaBox.appendChild(grad);

      const caption = document.createElement("div");
      caption.className = "reel-card-caption";

      const eyebrow = document.createElement("p");
      eyebrow.className = "reel-card-eyebrow";
      eyebrow.textContent = reel.eyebrow || "SPOTTED ON";

      const title = document.createElement("h3");
      title.className = "reel-card-title";
      title.textContent = reel.title;

      caption.append(eyebrow, title);
      mediaBox.appendChild(caption);

      if (reel.instagramUrl) {
        const insta = document.createElement("a");
        insta.className = "reel-card-insta";
        insta.href = reel.instagramUrl;
        insta.target = "_blank";
        insta.rel = "noopener noreferrer";
        insta.setAttribute("aria-label", "Instagram Post");
        insta.innerHTML = '<i class="fa-brands fa-instagram"></i>';
        mediaBox.appendChild(insta);
      }

      const footer = document.createElement("div");
      footer.className = "reel-card-footer";

      const linked = Array.isArray(reel.products) ? reel.products : [];
      if (linked.length === 1) {
        const p = linked[0];
        const mini = document.createElement("div");
        mini.className = "reel-mini-product";

        const pImg = document.createElement("img");
        pImg.src = p.images?.[0] || "/images/image/no-image.png";
        pImg.alt = p.name || "";

        const pInfo = document.createElement("div");
        pInfo.className = "reel-mini-info";

        const pName = document.createElement("p");
        pName.className = "reel-mini-name";
        pName.textContent = p.name;

        const pPrice = document.createElement("p");
        pPrice.className = "reel-mini-price";
        pPrice.textContent = `Rs. ${getSellingPrice(p).toLocaleString("en-IN")}`;

        pInfo.append(pName, pPrice);

        const cartBtn = document.createElement("button");
        cartBtn.type = "button";
        cartBtn.className = "reel-mini-cart";
        cartBtn.setAttribute("aria-label", "Add to cart");
        cartBtn.innerHTML = '<i class="fa-solid fa-cart-shopping"></i>';
        cartBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          addToCart(p);
        });

        mini.append(pImg, pInfo, cartBtn);
        footer.appendChild(mini);
      } else {
        const shopBtn = document.createElement("button");
        shopBtn.type = "button";
        shopBtn.className = "reel-shop-btn";
        shopBtn.textContent = "✦ Shop The Look";
        footer.appendChild(shopBtn);
      }

      card.append(mediaBox, footer);
      slide.appendChild(card);
      list.appendChild(slide);
    });

    section.style.display = "block";

    new Swiper(".reelsSwiper", {
      slidesPerView: 1.45,
      spaceBetween: 12,
      navigation: {
        nextEl: ".reels-next",
        prevEl: ".reels-prev",
      },
      breakpoints: {
        480: { slidesPerView: 2.15, spaceBetween: 14 },
        768: { slidesPerView: 3, spaceBetween: 18 },
        1024: { slidesPerView: 4, spaceBetween: 20 },
      },
    });
  } catch (err) {
    console.error("Failed to load reels:", err);
  }
}

async function loadHeroSection() {
  const videoEl = document.getElementById("heroLeftVideo");
  const sourceEl = document.getElementById("heroLeftVideoSource");
  const rightBox = document.getElementById("heroRightBox");
  if (!videoEl && !rightBox) return;

  try {
    const res = await fetch("/api/hero");
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !contentType.includes("application/json")) return;
    const data = await res.json();
    if (!data.success || !data.hero) return;

    const hero = data.hero;

    if (videoEl && hero.leftVideoUrl) {
      const nextUrl = String(hero.leftVideoUrl).trim();
      const currentUrl = sourceEl
        ? sourceEl.getAttribute("src")
        : videoEl.getAttribute("src");
      if (nextUrl && nextUrl !== currentUrl) {
        if (sourceEl) {
          sourceEl.setAttribute("src", nextUrl);
        } else {
          videoEl.setAttribute("src", nextUrl);
        }
        videoEl.load();
        videoEl.play().catch(() => {});
      }
    }

    if (!rightBox) return;

    if (hero.rightMode === "image" && hero.rightImageUrl) {
      rightBox.classList.add("is-image-mode");
      rightBox.innerHTML = "";

      const img = document.createElement("img");
      img.className = "hero-right-img";
      img.src = hero.rightImageUrl;
      img.alt = hero.rightHeading || "Bella Seven Hero";

      if (hero.rightImageLink && String(hero.rightImageLink).trim()) {
        const link = document.createElement("a");
        link.className = "hero-right-link";
        link.href = String(hero.rightImageLink).trim();
        link.appendChild(img);
        rightBox.appendChild(link);
      } else {
        rightBox.appendChild(img);
      }
    } else {
      rightBox.classList.remove("is-image-mode");
      const headingEl = document.getElementById("heroRightHeading");
      const subtitleEl = document.getElementById("heroRightSubtitle");
      const btnEl = document.getElementById("heroRightBtn");
      if (headingEl && hero.rightHeading) {
        headingEl.textContent = hero.rightHeading;
      }
      if (subtitleEl && hero.rightSubtitle) {
        subtitleEl.textContent = hero.rightSubtitle;
      }
      if (btnEl && hero.rightButtonText) {
        btnEl.textContent = hero.rightButtonText;
      }
    }
  } catch (err) {
    console.error("Failed to load hero section:", err);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadHeroSection();
  document
    .getElementById("reelModalClose")
    ?.addEventListener("click", closeReelModal);

  document
    .getElementById("reelModalOverlay")
    ?.addEventListener("click", (e) => {
      if (e.target.id === "reelModalOverlay") closeReelModal();
    });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeReelModal();
  });

  const container = document.getElementById("categoriesContainer");

  if (container) {
    container.addEventListener("click", (e) => {
      const card = e.target.closest(".cat-card");
      if (!card) return;

      const category = card.dataset.cat || "";
      if (!category) return;

      window.location.href = `/category.html?cat=${encodeURIComponent(category)}`;
    });
  }

  loadCategories();
  loadPromoBanners();
  loadReels();
  loadSizeGuides();

  // ✅ All Products button -> open Shop page
  document.getElementById("showAll")?.addEventListener("click", () => {
    window.location.href = "/shop.html";
  });
});

// function scrollToProducts() {
//   const section = document.getElementById("products-section");

//   if (section) {
//     section.scrollIntoView({
//       behavior: "smooth",
//     });
//   }
// }

function showAllProducts() {
  showProducts(allProducts);

  // scroll to section
  document.getElementById("products-section").scrollIntoView({
    behavior: "smooth",
  });
}

function goHome() {
  // 🔥 reset products
  showProducts(allProducts);

  // 🔥 remove active category highlight
  document
    .querySelectorAll(".cat-card")
    .forEach((c) => c.classList.remove("active"));

  // 🔥 scroll to top
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

function goShop() {
  showProducts(allProducts);

  document
    .querySelectorAll(".cat-card")
    .forEach((c) => c.classList.remove("active"));

  const section = document.getElementById("products-section");

  // Sirf tab scroll karo jab user products section ke upar ho
  if (window.scrollY < section.offsetTop - 100) {
    section.scrollIntoView({
      behavior: "smooth",
    });
  }

  closeMenu();
}

function toggleMenu(e) {
  e.stopPropagation();

  document.getElementById("sidebar").classList.toggle("active");
  document.getElementById("overlay").classList.toggle("active");
}

function closeMenu() {
  document.getElementById("sidebar").classList.remove("active");
  document.getElementById("overlay").classList.remove("active");
}

function handleNavClick(e) {
  e.preventDefault();
  e.stopPropagation();

  const cat = e.target.dataset.cat;

  if (cat) {
    const filtered = allProducts.filter(
      (p) => p.category.toLowerCase() === cat.toLowerCase(),
    );

    showProducts(filtered);

    document.getElementById("products-section")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  // 👉 close after click
  closeMenu();
}

function goToCart() {
  window.location.href = "cart.html";
}

// update count
function updateCartCount() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];

  const cartCount = document.getElementById("cartCount");

  if (!cartCount) return;

  let totalItems = 0;

  cart.forEach((item) => {
    totalItems += item.quantity || 1;
  });

  cartCount.innerText = totalItems;
}

updateCartCount();

loadProducts().then(() => {
  // BEST SELLER SWIPER
  new Swiper(".bestSellerSwiper", {
    loop: false,

    speed: 1200,

    spaceBetween: 14,

    autoplay: {
      delay: 2800,
      disableOnInteraction: false,
    },

    pagination: {
      el: ".bestSellerSwiper .swiper-pagination",
      clickable: true,
    },

    breakpoints: {
      0: {
        slidesPerView: 1.45,
        spaceBetween: 12,
      },

      460: {
        slidesPerView: 2,
        spaceBetween: 14,
      },

      768: {
        slidesPerView: 3,
        spaceBetween: 18,
      },

      1024: {
        slidesPerView: 4,
        spaceBetween: 22,
      },
    },
  });

  // NEW ARRIVAL SWIPER
  new Swiper(".newArrivalSwiper", {
    loop: false,

    speed: 1200,

    spaceBetween: 14,

    autoplay: {
      delay: 3200,
      disableOnInteraction: false,
    },

    pagination: {
      el: ".newArrivalSwiper .swiper-pagination",
      clickable: true,
    },

    breakpoints: {
      0: {
        slidesPerView: 1.45,
        spaceBetween: 12,
      },

      460: {
        slidesPerView: 2,
        spaceBetween: 14,
      },

      768: {
        slidesPerView: 3,
        spaceBetween: 18,
      },

      1024: {
        slidesPerView: 4,
        spaceBetween: 22,
      },
    },
  });
});

async function loadCustomerShowcase() {
  const section = document.getElementById("customerShowcaseSection");
  const grid = document.getElementById("customerShowcaseGrid");
  if (!section || !grid) return;

  try {
    const res = await fetch("/api/showcase");
    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];

    grid.replaceChildren();
    if (items.length === 0) {
      section.style.display = "none";
      return;
    }

    const lightbox = document.getElementById("showcaseLightbox");
    const lbImg = document.getElementById("showcaseLightboxImg");
    const lbTitle = document.getElementById("showcaseLightboxTitle");
    const lbLink = document.getElementById("showcaseLightboxLink");
    const lbClose = document.getElementById("showcaseLightboxClose");

    if (lbClose && lightbox) {
      lbClose.onclick = () => (lightbox.style.display = "none");
      lightbox.onclick = (e) => {
        if (e.target === lightbox) lightbox.style.display = "none";
      };
    }

    items.forEach((item) => {
      const card = document.createElement("div");
      card.className = "customer-showcase-card";

      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.title || "Bella Seven Customer Showcase";
      img.loading = "lazy";
      card.appendChild(img);

      card.addEventListener("click", () => {
        if (!lightbox || !lbImg) return;
        lbImg.src = item.image;
        lbTitle.textContent = item.title || "Bella Seven Customer Look";
        const linkedProd =
          item.productId && typeof item.productId === "object"
            ? item.productId
            : null;
        if (linkedProd && linkedProd._id) {
          lbLink.href = `/product-detail-page.html?id=${encodeURIComponent(linkedProd._id)}`;
          lbLink.textContent = `Shop ${linkedProd.name || "Jewellery"} →`;
          lbLink.style.display = "inline-block";
        } else {
          lbLink.style.display = "none";
        }
        lightbox.style.display = "flex";
      });

      grid.appendChild(card);
    });

    if (window.__bellaShowcaseAutoTimer) {
      clearInterval(window.__bellaShowcaseAutoTimer);
      window.__bellaShowcaseAutoTimer = null;
    }

    let isShowcasePaused = false;
    grid.onmouseenter = () => {
      isShowcasePaused = true;
    };
    grid.onmouseleave = () => {
      isShowcasePaused = false;
    };
    grid.addEventListener("touchstart", () => {
      isShowcasePaused = true;
    }, { passive: true });
    grid.addEventListener("touchend", () => {
      setTimeout(() => {
        isShowcasePaused = false;
      }, 1500);
    }, { passive: true });

    section.style.display = "block";

    window.__bellaShowcaseAutoTimer = setInterval(() => {
      if (isShowcasePaused) return;
      if (lightbox && lightbox.style.display === "flex") return;
      if (grid.scrollWidth <= grid.clientWidth + 6) return;

      const firstCard = grid.querySelector(".customer-showcase-card");
      const gap = parseFloat(getComputedStyle(grid).gap || "18") || 18;
      const step = firstCard ? firstCard.offsetWidth + gap : 280;

      if (grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 8) {
        grid.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        grid.scrollBy({ left: step, behavior: "smooth" });
      }
    }, 2500);
  } catch (err) {
    console.error("Load customer showcase error:", err);
  }
}

async function loadHomepageBlogs() {
  const section = document.getElementById("blogsSection");
  const grid = document.getElementById("blogsGrid");
  if (!section || !grid) return;

  try {
    const res = await fetch("/api/blogs");
    const data = await res.json();
    const blogs = Array.isArray(data.blogs) ? data.blogs : [];

    if (!data.success || blogs.length === 0) {
      section.style.display = "none";
      return;
    }

    grid.innerHTML = "";
    blogs.forEach((blog) => {
      const card = document.createElement("a");
      card.className = "blog-home-card";
      card.href = `/blog-detail.html?id=${encodeURIComponent(blog.slug || blog._id)}`;

      const thumb = document.createElement("div");
      thumb.className = "blog-home-thumb";

      const img = document.createElement("img");
      img.src = blog.coverImage || "/images/image/no-image.png";
      img.alt = blog.title || "Bella Seven Blog";
      img.loading = "lazy";
      thumb.appendChild(img);

      const title = document.createElement("h3");
      title.className = "blog-home-title";
      title.textContent = blog.title || "";

      card.append(thumb, title);
      grid.appendChild(card);
    });

    const prevBtn = document.getElementById("blogsPrevBtn");
    const nextBtn = document.getElementById("blogsNextBtn");

    const syncNavButtons = () => {
      if (!prevBtn || !nextBtn) return;
      const canScroll = grid.scrollWidth > grid.clientWidth + 4;
      prevBtn.style.display = canScroll ? "inline-flex" : "none";
      nextBtn.style.display = canScroll ? "inline-flex" : "none";
    };

    if (prevBtn && nextBtn) {
      prevBtn.onclick = () => grid.scrollBy({ left: -420, behavior: "smooth" });
      nextBtn.onclick = () => {
        if (grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 8) {
          grid.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          grid.scrollBy({ left: 420, behavior: "smooth" });
        }
      };
      requestAnimationFrame(syncNavButtons);
      window.addEventListener("resize", syncNavButtons);
    }

    section.style.display = "block";
  } catch (err) {
    console.error("Load homepage blogs error:", err);
  }
}

function scrollToProducts() {
  const section = document.getElementById("products-section");

  if (section) {
    section.scrollIntoView({
      behavior: "smooth",
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  updateCartCount();
  loadCustomerShowcase();
  loadHomepageBlogs();
});

async function subscribeNewsletter() {
  const emailInput = document.getElementById("newsletterEmail");

  const email = emailInput.value.trim();

  // EMPTY CHECK

  if (email === "") {
    alert("bellaseven.store@gmail.com");

    return;
  }

  // EMAIL CHECK

  if (!email.includes("@")) {
    alert("bellaseven.store@gmail.com");

    return;
  }

  try {
    const res = await fetch("/api/newsletter/subscribe", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        email,
      }),
    });

    const data = await res.json();

    // SUCCESS / ERROR MESSAGE

    alert(data.message);

    // CLEAR INPUT

    if (data.success) {
      emailInput.value = "";
    }
  } catch (err) {
    console.log(err);

    alert("Something went wrong ❌");
  }
}

const searchInput = document.getElementById("searchInput");

const suggestionBox = document.getElementById("searchSuggestions");

const clearSearch = document.getElementById("clearSearch");

// =========================
// LIVE SEARCH
// =========================

if (searchInput && suggestionBox && clearSearch) {
  searchInput.addEventListener("input", () => {
    const keyword = searchInput.value.toLowerCase().trim();

    clearSearch.style.display = keyword ? "flex" : "none";

    if (keyword === "") {
      showProducts(allProducts);

      showRecentSearches();

      return;
    }

    const filtered = allProducts.filter(
      (product) =>
        product.name.toLowerCase().includes(keyword) ||
        product.category.toLowerCase().includes(keyword),
    );

    showProducts(filtered);

    saveRecentSearch(keyword);

    // Suggestions

    selectedIndex = -1;

    suggestionBox.innerHTML = "";

    if (filtered.length === 0) {
      suggestionBox.style.display = "none";

      return;
    }

    filtered.slice(0, 5).forEach((product) => {
      const item = document.createElement("div");

      item.className = "search-item";

      item.innerHTML = `💎 ${product.name}`;

      item.onclick = () => {
        window.location.href = `/product-detail-page.html?id=${product._id}`;
      };

      suggestionBox.appendChild(item);
    });

    suggestionBox.style.display = "block";
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-section")) {
      suggestionBox.style.display = "none";
    }
  });

  clearSearch.addEventListener("click", () => {
    searchInput.value = "";

    clearSearch.style.display = "none";

    showProducts(allProducts);

    showRecentSearches();

    searchInput.focus();
  });

  searchInput.addEventListener("keydown", (e) => {
    const items = document.querySelectorAll(".search-item");

    if (!items.length) return;

    // DOWN
    if (e.key === "ArrowDown") {
      e.preventDefault();

      selectedIndex++;

      if (selectedIndex >= items.length) selectedIndex = 0;

      updateSelection(items);
    }

    // UP
    else if (e.key === "ArrowUp") {
      e.preventDefault();

      selectedIndex--;

      if (selectedIndex < 0) selectedIndex = items.length - 1;

      updateSelection(items);
    }

    // ENTER
    else if (e.key === "Enter") {
      e.preventDefault();

      if (selectedIndex >= 0) {
        items[selectedIndex].click();
      }
    }
  });
}

function updateSelection(items) {
  items.forEach((item) => {
    item.classList.remove("selected");
  });

  if (selectedIndex >= 0) {
    items[selectedIndex].classList.add("selected");

    items[selectedIndex].scrollIntoView({
      block: "nearest",
    });
  }
}

// =========================
// RECENT SEARCHES
// =========================

function saveRecentSearch(keyword) {
  if (!keyword) return;

  let recent = JSON.parse(localStorage.getItem("recentSearches")) || [];

  // Duplicate remove
  recent = recent.filter((item) => item !== keyword);

  // New search first
  recent.unshift(keyword);

  // Max 5
  recent = recent.slice(0, 5);

  localStorage.setItem("recentSearches", JSON.stringify(recent));
}

function showRecentSearches() {
  const recent = JSON.parse(localStorage.getItem("recentSearches")) || [];

  suggestionBox.innerHTML = "";

  if (recent.length > 0) {
    const title = document.createElement("div");

    title.className = "search-title";

    title.innerHTML = "🕘 Recent Searches";

    suggestionBox.appendChild(title);

    recent.forEach((item) => {
      const div = document.createElement("div");

      div.className = "search-item";

      div.innerHTML = `💎 ${item}`;

      div.onclick = () => {
        searchInput.value = item;

        searchInput.dispatchEvent(new Event("input"));
      };

      suggestionBox.appendChild(div);
    });
  }

  showPopularSearches();

  suggestionBox.style.display = "block";
}

// =========================
// POPULAR SEARCHES
// =========================

function showPopularSearches() {
  const popular = ["Ring", "Necklace", "Earrings", "Bangles", "Bracelet"];

  const title = document.createElement("div");

  title.className = "search-title";

  title.innerHTML = "⭐ Popular Searches";

  suggestionBox.appendChild(title);

  popular.forEach((item) => {
    const div = document.createElement("div");

    div.className = "search-item";

    div.innerHTML = `💎 ${item}`;

    div.onclick = () => {
      searchInput.value = item;

      searchInput.dispatchEvent(new Event("input"));
    };

    suggestionBox.appendChild(div);
  });
}

// =========================
// KEYBOARD NAVIGATION
// =========================

let selectedIndex = -1;
