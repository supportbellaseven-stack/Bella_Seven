/* ============================================= */
/* BELLA SEVEN - SHARED HEADER & OFFER BAR       */
/* ============================================= */
(function () {
  if (window.__bellaHeaderLoaded) return;
  if (window.location.pathname.includes("/admin")) return;
  window.__bellaHeaderLoaded = true;

  function ensureStylesheet(selector, href, onLoad) {
    let link = document.querySelector(selector);
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      if (typeof onLoad === "function") {
        link.addEventListener("load", onLoad);
      }
      document.head.appendChild(link);
    }
    return link;
  }

  function ensureScript(selector, src) {
    if (!document.querySelector(selector)) {
      const s = document.createElement("script");
      s.src = src;
      s.defer = true;
      document.body.appendChild(s);
    }
  }

  function ensureNavHelpers() {
    if (typeof window.toggleMenu !== "function") {
      window.toggleMenu = function (e) {
        if (e) e.stopPropagation();
        document.getElementById("sidebar")?.classList.toggle("active");
        document.getElementById("overlay")?.classList.toggle("active");
      };
    }

    if (typeof window.closeMenu !== "function") {
      window.closeMenu = function () {
        document.getElementById("sidebar")?.classList.remove("active");
        document.getElementById("overlay")?.classList.remove("active");
      };
    }

    if (typeof window.logout !== "function") {
      window.logout = function () {
        localStorage.removeItem("user");
        localStorage.removeItem("userToken");
        window.location.href = "/pages/login.html";
      };
    }
  }

  function hydrateSidebarAuthAndBadges() {
    let parsedUser = null;
    try {
      parsedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      parsedUser = null;
    }

    const authArea = document.getElementById("authArea");
    const authActionArea = document.getElementById("authActionArea");

    if (authArea && !authArea.children.length) {
      const wrap = document.createElement("div");
      wrap.className = parsedUser ? "user-profile" : "guest-profile";

      const avatar = document.createElement("div");
      avatar.className = "user-avatar";
      avatar.innerHTML = '<i class="fa-solid fa-user"></i>';

      const details = document.createElement("div");
      details.className = "user-details";
      const h3 = document.createElement("h3");
      h3.textContent = parsedUser ? parsedUser.name || "Bella User" : "Guest";
      const p = document.createElement("p");
      p.textContent = parsedUser
        ? parsedUser.email || parsedUser.phone || ""
        : "Please Login";

      details.append(h3, p);
      wrap.append(avatar, details);
      authArea.appendChild(wrap);
    }

    if (authActionArea && !authActionArea.children.length) {
      authActionArea.innerHTML = parsedUser
        ? '<a href="#" onclick="logout(); return false;"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>'
        : '<a href="/pages/login.html" data-page="login"><i class="fa-solid fa-right-to-bracket"></i> Login</a>';
    }

    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const wishlist = JSON.parse(localStorage.getItem("wishlist") || "[]");
    const totalQty = Array.isArray(cart)
      ? cart.reduce((sum, item) => sum + Number(item.qty || item.quantity || 1), 0)
      : 0;

    const cartBadge = document.getElementById("cartBadge");
    if (cartBadge) cartBadge.textContent = totalQty;
    const wishlistBadge = document.getElementById("wishlistBadge");
    if (wishlistBadge) wishlistBadge.textContent = Array.isArray(wishlist) ? wishlist.length : 0;

    const path = window.location.pathname.toLowerCase();
    document.querySelectorAll(".sidebar a[data-href-match]").forEach((a) => {
      if (path.includes(a.dataset.hrefMatch)) {
        a.classList.add("active");
      }
    });
  }

  function syncStoreHeaderOffset() {
    const nav = document.querySelector(".navbar");
    const offerBar = document.getElementById("homepageOfferBar");
    if (!nav) return;

    const navHeight = nav.getBoundingClientRect().height || 108;
    const offerVisible =
      offerBar && window.getComputedStyle(offerBar).display !== "none";
    document.body.classList.toggle("has-offer-bar", Boolean(offerVisible));
    const offerHeight = offerVisible
      ? offerBar.getBoundingClientRect().height || 30
      : 0;
    const offset = Math.round(navHeight + offerHeight);

    const profileMain = document.querySelector(".profile-main");
    if (profileMain) {
      profileMain.style.marginTop = `${offset + 24}px`;
      return;
    }

    document.body.style.paddingTop = `${offset}px`;
  }

  function buildNavbarElement() {
    const nav = document.createElement("nav");
    nav.className = "navbar";
    nav.innerHTML = `
      <a href="/" class="logo" aria-label="Bella Seven Home">
        <img
          src="/images/logo/bella logo ( social media ).png"
          alt="Bella Seven"
          class="logo-img"
        />
      </a>

      <div class="menu-toggle" onclick="toggleMenu(event)">☰</div>
      <div id="overlay" onclick="closeMenu()"></div>

      <div class="header-right-actions">
        <div class="header-search-wrap" id="headerSearchWrap">
          <div class="header-search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              id="headerSearchInput"
              placeholder="Search jewellery..."
              autocomplete="off"
            />
            <button
              type="button"
              id="headerSearchClear"
              class="header-search-clear"
              aria-label="Clear search"
            >
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <button
            type="button"
            id="headerSearchToggle"
            class="header-icon-btn"
            aria-label="Search"
            title="Search"
          >
            <i class="fa-solid fa-magnifying-glass"></i>
          </button>

          <div
            class="header-search-dropdown"
            id="headerSearchDropdown"
          ></div>
        </div>

        <a
          href="/"
          class="header-icon-btn"
          aria-label="Home"
          title="Back to Home"
        >
          <i class="fa-solid fa-house"></i>
        </a>

        <a
          href="/pages/profile.html"
          id="headerProfileBtn"
          class="header-profile-btn"
          title="My Profile"
        >
          <i class="fa-regular fa-user"></i>
        </a>
      </div>

      <div class="sidebar" id="sidebar">
        <span class="close-btn" onclick="closeMenu()">
          <i class="fa-solid fa-xmark"></i>
        </span>

        <div id="authArea"></div>
        <hr class="sidebar-divider" />

        <a href="/" data-page="home">
          <i class="fa-solid fa-house"></i>
          Home
        </a>

        <a href="/shop.html" data-page="shop" data-href-match="/shop.html">
          <i class="fa-solid fa-store"></i>
          Shop
        </a>

        <a href="/blogs.html" data-page="blogs" data-href-match="/blog">
          <i class="fa-regular fa-newspaper"></i>
          Blogs
        </a>

        <a href="/wishlist.html" data-page="wishlist" data-href-match="/wishlist.html">
          <i class="fa-solid fa-heart"></i>
          Wishlist
          <span id="wishlistBadge" class="menu-badge">0</span>
        </a>

        <a href="/cart.html" data-page="cart" data-href-match="/cart.html">
          <i class="fa-solid fa-cart-shopping"></i>
          Cart
          <span id="cartBadge" class="menu-badge">0</span>
        </a>

        <a href="/pages/my-orders.html" data-page="my orders" data-href-match="/order">
          <i class="fa-solid fa-box"></i>
          My Orders
        </a>

        <a href="/pages/profile.html" data-page="my profile" data-href-match="/profile.html">
          <i class="fa-solid fa-user"></i>
          My Profile
        </a>

        <a href="/contact.html" data-page="contact us" data-href-match="/contact.html">
          <i class="fa-solid fa-phone"></i>
          Contact Us
        </a>

        <a href="/pages/about.html" data-page="about us" data-href-match="/about.html">
          <i class="fa-solid fa-circle-info"></i>
          About Us
        </a>

        <hr class="sidebar-divider" />

        <div id="authActionArea"></div>
      </div>
    `;
    return nav;
  }

  function buildOfferBarElement() {
    const bar = document.createElement("div");
    bar.id = "homepageOfferBar";
    bar.className = "homepage-offer-bar";
    bar.style.display = "none";
    bar.innerHTML = `
      <div class="homepage-offer-track">
        <div id="homepageOfferContent" class="homepage-offer-content"></div>
        <div
          id="homepageOfferContentClone"
          class="homepage-offer-content"
          aria-hidden="true"
        ></div>
      </div>
    `;
    return bar;
  }

  function initStoreHeader() {
    ensureStylesheet('link[href*="font-awesome"]', "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css");
    ensureStylesheet('link[href*="/css/navbar.css"]', "/css/navbar.css?v=20261223b", syncStoreHeaderOffset);
    ensureStylesheet('link[href*="/css/store-header.css"]', "/css/store-header.css?v=20261223b", syncStoreHeaderOffset);

    document.body.classList.add("has-bella-header");
    ensureNavHelpers();

    let nav = document.querySelector("nav.navbar");
    if (!nav) {
      nav = buildNavbarElement();
      document.body.prepend(nav);
    }

    if (!document.getElementById("homepageOfferBar")) {
      const offerBar = buildOfferBarElement();
      nav.insertAdjacentElement("afterend", offerBar);
    }

    hydrateSidebarAuthAndBadges();
    syncStoreHeaderOffset();
    requestAnimationFrame(syncStoreHeaderOffset);
    window.addEventListener("load", syncStoreHeaderOffset);

    const offerBarEl = document.getElementById("homepageOfferBar");
    if (offerBarEl && typeof MutationObserver !== "undefined") {
      new MutationObserver(syncStoreHeaderOffset).observe(offerBarEl, {
        attributes: true,
        attributeFilter: ["style", "class"],
      });
    }
    window.addEventListener("resize", syncStoreHeaderOffset);

    ensureScript('script[src*="homepage-offer.js"]', "/js/homepage-offer.js?v=20261223b");
    ensureScript('script[src*="header-actions.js"]', "/js/header-actions.js?v=20261223b");
  }

  if (document.body) {
    initStoreHeader();
  } else {
    document.addEventListener("DOMContentLoaded", initStoreHeader);
  }
})();

