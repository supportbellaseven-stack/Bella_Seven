(function () {
  if (window.__bellaHeaderActionsInitialized) return;
  window.__bellaHeaderActionsInitialized = true;

  let cachedProducts = null;
  let fetchPromise = null;
  let cachedHeaderCatalog = null;
  let catalogPromise = null;

  async function getHeaderCatalogData() {
    if (cachedHeaderCatalog) return cachedHeaderCatalog;
    if (!catalogPromise) {
      catalogPromise = fetch("/api/categories")
        .then((res) => (res.ok ? res.json() : {}))
        .then((data) => {
          const normalCategories = Array.isArray(data.categories)
            ? data.categories
                .filter((c) => c && c.active !== false)
                .slice(0, 3)
            : [];

          let groups = [];
          if (Array.isArray(data.groups)) {
            groups = data.groups.filter(
              (g) => g && g.active !== false && g.showInHeader !== false
            );
          } else if (Array.isArray(data.accessoryCategories)) {
            groups = [
              {
                name: "Accessories",
                slug: "accessories",
                showInHeader: true,
                active: true,
                categories: data.accessoryCategories,
              },
            ];
          }

          cachedHeaderCatalog = { normalCategories, groups };
          return cachedHeaderCatalog;
        })
        .catch(() => ({ normalCategories: [], groups: [] }));
    }
    return catalogPromise;
  }

  function renderGroupLinks(
    container,
    items,
    groupSlug,
    className,
    emptyClassName
  ) {
    if (!container) return;
    container.replaceChildren();
    if (!items || !items.length) {
      const empty = document.createElement("div");
      empty.className = emptyClassName;
      empty.textContent = "No categories added yet";
      container.appendChild(empty);
      return;
    }
    items.forEach((cat) => {
      const link = document.createElement("a");
      link.className = className;
      const catSlug =
        cat.slug ||
        `${
          groupSlug === "accessories" ? "accessory" : `group-${groupSlug}`
        }-${String(cat.name || "").toLowerCase()}`;
      link.href = `/category.html?cat=${encodeURIComponent(
        catSlug
      )}&group=${encodeURIComponent(groupSlug)}`;
      link.textContent = cat.name;
      container.appendChild(link);
    });
  }

  async function initHeaderMenuGroups() {
    const nav = document.querySelector(".navbar");
    if (!nav) return;

    const { normalCategories, groups } = await getHeaderCatalogData();

    let centerNav = document.getElementById("headerCenterNav");
    if (!centerNav) {
      centerNav = document.createElement("div");
      centerNav.className = "header-center-nav";
      centerNav.id = "headerCenterNav";

      const rightActions = nav.querySelector(".header-right-actions");
      if (rightActions) {
        nav.insertBefore(centerNav, rightActions);
      } else {
        nav.appendChild(centerNav);
      }
    }

    centerNav.replaceChildren();

    // 1. Best Sellers link
    const bestLink = document.createElement("a");
    bestLink.className = "header-nav-link";
    bestLink.href = "/#best-sellers";
    bestLink.textContent = "Best Sellers";
    centerNav.appendChild(bestLink);

    // 2. First 3 normal categories (sorted by displayOrder)
    normalCategories.forEach((cat) => {
      const catSlug = cat.slug || String(cat.name || "").toLowerCase();
      const catLink = document.createElement("a");
      catLink.className = "header-nav-link";
      catLink.href = `/category.html?cat=${encodeURIComponent(catSlug)}`;
      catLink.textContent = cat.name;
      centerNav.appendChild(catLink);
    });

    // 3. Dynamic header groups with dropdowns
    groups.forEach((g) => {
      const dropWrap = document.createElement("div");
      dropWrap.className = "header-dropdown-wrap";
      dropWrap.dataset.groupSlug = g.slug;

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "header-nav-trigger";
      trigger.setAttribute("aria-expanded", "false");

      const labelSpan = document.createElement("span");
      labelSpan.textContent = g.name;
      const chevron = document.createElement("i");
      chevron.className = "fa-solid fa-chevron-down header-nav-chevron";
      trigger.append(labelSpan, chevron);

      const menu = document.createElement("div");
      menu.className = "header-nav-dropdown";
      menu.setAttribute("role", "menu");
      renderGroupLinks(
        menu,
        g.categories || [],
        g.slug,
        "header-nav-dropdown-item",
        "header-nav-dropdown-empty"
      );

      dropWrap.append(trigger, menu);
      centerNav.appendChild(dropWrap);

      let closeTimer = null;

      const openWrap = () => {
        if (closeTimer) {
          clearTimeout(closeTimer);
          closeTimer = null;
        }
        centerNav.querySelectorAll(".header-dropdown-wrap").forEach((w) => {
          if (w !== dropWrap) {
            w.classList.remove("is-open");
            w.querySelector(".header-nav-trigger")?.setAttribute(
              "aria-expanded",
              "false"
            );
          }
        });
        dropWrap.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      };

      const scheduleClose = () => {
        if (closeTimer) clearTimeout(closeTimer);
        closeTimer = setTimeout(() => {
          dropWrap.classList.remove("is-open");
          trigger.setAttribute("aria-expanded", "false");
        }, 180);
      };

      dropWrap.addEventListener("mouseenter", openWrap);
      dropWrap.addEventListener("mouseleave", scheduleClose);
      menu.addEventListener("mouseenter", openWrap);

      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        if (closeTimer) {
          clearTimeout(closeTimer);
          closeTimer = null;
        }
        const willOpen = !dropWrap.classList.contains("is-open");
        if (willOpen) {
          openWrap();
        } else {
          dropWrap.classList.remove("is-open");
          trigger.setAttribute("aria-expanded", "false");
        }
      });
    });

    // 4. Blogs link
    const blogsLink = document.createElement("a");
    blogsLink.className = "header-nav-link";
    blogsLink.href = "/blogs.html";
    blogsLink.textContent = "Blogs";
    centerNav.appendChild(blogsLink);

    // Highlight active top-level link
    const currentPath = window.location.pathname.toLowerCase();
    const currentSearch = window.location.search.toLowerCase();
    const currentHash = window.location.hash.toLowerCase();
    centerNav.querySelectorAll("a.header-nav-link").forEach((link) => {
      const href = (link.getAttribute("href") || "").toLowerCase();
      if (href.startsWith("/#") && (currentPath === "/" || currentPath === "/index.html") && currentHash === href.slice(1)) {
        link.classList.add("is-active");
      } else if (href === "/blogs.html" && currentPath.includes("/blog")) {
        link.classList.add("is-active");
      } else if (href.includes("category.html?cat=") && currentPath.includes("category.html")) {
        const param = href.split("category.html")[1];
        if (param && currentSearch.includes(param)) {
          link.classList.add("is-active");
        }
      }
    });

    if (!window.__bellaHeaderGroupDropdownDocBound) {
      window.__bellaHeaderGroupDropdownDocBound = true;
      document.addEventListener("click", (e) => {
        document.querySelectorAll(".header-dropdown-wrap.is-open").forEach((w) => {
          if (!w.contains(e.target)) {
            w.classList.remove("is-open");
            w.querySelector(".header-nav-trigger")?.setAttribute(
              "aria-expanded",
              "false"
            );
          }
        });
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          document.querySelectorAll(".header-dropdown-wrap.is-open").forEach((w) => {
            w.classList.remove("is-open");
            w.querySelector(".header-nav-trigger")?.setAttribute(
              "aria-expanded",
              "false"
            );
          });
        }
      });
    }

    const sidebar = document.getElementById("sidebar");
    if (sidebar) {
      sidebar.querySelectorAll(".sidebar-acc-group").forEach((el) => el.remove());

      const shopLink = sidebar.querySelector(
        'a[data-page="shop"], a[href*="shop.html"]'
      );
      const ordersLink = sidebar.querySelector(
        'a[data-page="my orders"], a[href*="my-orders"]'
      );
      let insertAnchor = shopLink || null;

      groups.forEach((g) => {
        const groupEl = document.createElement("div");
        groupEl.className = "sidebar-acc-group";
        groupEl.dataset.groupSlug = g.slug;

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "sidebar-acc-toggle";
        toggleBtn.setAttribute("aria-expanded", "false");

        const leftSpan = document.createElement("span");
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-gem";
        leftSpan.append(icon, document.createTextNode(` ${g.name}`));

        const chev = document.createElement("i");
        chev.className = "fa-solid fa-chevron-down sidebar-acc-chevron";
        toggleBtn.append(leftSpan, chev);

        const subMenu = document.createElement("div");
        subMenu.className = "sidebar-acc-menu";
        renderGroupLinks(
          subMenu,
          g.categories || [],
          g.slug,
          "sidebar-acc-link",
          "sidebar-acc-empty"
        );

        groupEl.append(toggleBtn, subMenu);

        toggleBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const willOpen = !groupEl.classList.contains("is-open");
          groupEl.classList.toggle("is-open", willOpen);
          toggleBtn.setAttribute("aria-expanded", String(willOpen));
        });

        if (insertAnchor && insertAnchor.parentNode === sidebar) {
          insertAnchor.insertAdjacentElement("afterend", groupEl);
          insertAnchor = groupEl;
        } else if (ordersLink && ordersLink.parentNode === sidebar) {
          sidebar.insertBefore(groupEl, ordersLink);
        } else {
          sidebar.appendChild(groupEl);
        }
      });
    }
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

  async function getProducts() {
    if (Array.isArray(window.allProducts) && window.allProducts.length > 0) {
      cachedProducts = window.allProducts;
      return cachedProducts;
    }
    if (cachedProducts) return cachedProducts;
    if (!fetchPromise) {
      fetchPromise = fetch("/api/products")
        .then((res) => res.json())
        .then((data) => {
          cachedProducts = Array.isArray(data) ? data : [];
          return cachedProducts;
        })
        .catch(() => []);
    }
    return fetchPromise;
  }

  function ensureBrandWordmark(nav) {
    if (!nav) return;
    let logoEl = nav.querySelector(".logo");
    if (!logoEl) return;

    if (logoEl.tagName !== "A") {
      logoEl.setAttribute("role", "link");
      logoEl.setAttribute("aria-label", "Bella Seven Home");
      logoEl.style.cursor = "pointer";
    }

    if (!logoEl.querySelector(".logo-brand-text")) {
      const brandText = document.createElement("div");
      brandText.className = "logo-brand-text";
      brandText.innerHTML =
        '<span class="logo-brand-name">BELLA SEVEN</span>' +
        '<span class="logo-brand-tagline">Fine Jewellery</span>';
      logoEl.appendChild(brandText);
    }
  }

  function bindNavbarScrollState(nav) {
    if (!nav || window.__bellaNavScrollBound) return;
    window.__bellaNavScrollBound = true;
    const syncScroll = () => {
      nav.classList.toggle("is-scrolled", window.scrollY > 18);
    };
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
  }

  function syncOfferBarOffsetClass() {
    const offerBar = document.getElementById("homepageOfferBar");
    if (!offerBar) return;
    const update = () => {
      const visible = window.getComputedStyle(offerBar).display !== "none";
      document.body.classList.toggle("has-offer-bar", visible);
    };
    update();
    if (typeof MutationObserver !== "undefined" && !window.__bellaOfferObserverBound) {
      window.__bellaOfferObserverBound = true;
      new MutationObserver(update).observe(offerBar, {
        attributes: true,
        attributeFilter: ["style", "class"],
      });
    }
  }

  function initHeaderActions() {
    const mainNav = document.querySelector(".navbar");
    ensureBrandWordmark(mainNav);
    bindNavbarScrollState(mainNav);
    syncOfferBarOffsetClass();

    document.querySelectorAll(".navbar .logo").forEach((logoEl) => {
      if (logoEl.dataset.scrollTopBound) return;
      logoEl.dataset.scrollTopBound = "true";
      logoEl.addEventListener("click", (e) => {
        const path = window.location.pathname.toLowerCase();
        if (path === "/" || path === "/index.html") {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else if (logoEl.tagName !== "A") {
          window.location.href = "/";
        }
      });
    });

    const wrap = document.getElementById("headerSearchWrap");
    const nav = wrap?.closest(".navbar") || document.querySelector(".navbar");
    const input = document.getElementById("headerSearchInput");
    const clearBtn = document.getElementById("headerSearchClear");
    const dropdown = document.getElementById("headerSearchDropdown");
    const searchToggle = document.getElementById("headerSearchToggle");
    const profileBtn = document.getElementById("headerProfileBtn");

    function setSearchOpen(open) {
      if (!wrap) return;
      wrap.classList.toggle("is-open", open);
      if (nav) nav.classList.toggle("is-mobile-search-open", open);
      if (!open && dropdown) {
        dropdown.style.display = "none";
      }
    }

    if (profileBtn) {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      const token = localStorage.getItem("userToken");
      if (user && token) {
        profileBtn.href = "/pages/profile.html";
        profileBtn.title = `My Profile (${user.name || user.email || "Account"})`;
        profileBtn.classList.add("is-logged-in");
      } else {
        profileBtn.href = "/pages/login.html";
        profileBtn.title = "Login / My Profile";
      }
    }

    const authArea = document.getElementById("authArea");
    if (authArea && !authArea.dataset.profileClickBound) {
      authArea.dataset.profileClickBound = "true";
      authArea.setAttribute("role", "button");
      authArea.setAttribute("tabindex", "0");
      authArea.title = "Open My Profile";
      const openProfileFromSidebar = () => {
        let storedUser = null;
        try {
          storedUser = JSON.parse(localStorage.getItem("user") || "null");
        } catch {
          storedUser = null;
        }
        const storedToken = localStorage.getItem("userToken");
        if (storedUser && storedToken) {
          window.location.href = "/pages/profile.html";
        } else {
          window.location.href = "/pages/login.html";
        }
      };
      authArea.addEventListener("click", openProfileFromSidebar);
      authArea.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openProfileFromSidebar();
        }
      });
    }

    const closeSidebarMenu = () => {
      if (typeof window.closeMenu === "function") {
        window.closeMenu();
        return;
      }
      document.getElementById("sidebar")?.classList.remove("active");
      document.getElementById("overlay")?.classList.remove("active");
    };

    const overlayEl = document.getElementById("overlay");
    if (overlayEl && !overlayEl.dataset.closeBound) {
      overlayEl.dataset.closeBound = "true";
      overlayEl.addEventListener("click", closeSidebarMenu);
    }

    if (!window.__bellaSidebarOutsideClickBound) {
      window.__bellaSidebarOutsideClickBound = true;
      document.addEventListener("click", (e) => {
        const sidebarEl = document.getElementById("sidebar");
        if (!sidebarEl || !sidebarEl.classList.contains("active")) return;
        if (sidebarEl.contains(e.target)) return;
        if (e.target.closest(".menu-toggle")) return;
        closeSidebarMenu();
      });
    }

    initHeaderMenuGroups();

    if (!input || !dropdown) return;

    function renderDropdown(matches, keyword) {
      dropdown.replaceChildren();

      if (!keyword) {
        dropdown.style.display = "none";
        return;
      }

      if (matches.length === 0) {
        const empty = document.createElement("div");
        empty.className = "header-search-empty";
        empty.textContent = `No jewellery found for "${keyword}"`;
        dropdown.appendChild(empty);
        dropdown.style.display = "block";
        return;
      }

      matches.slice(0, 6).forEach((p) => {
        const item = document.createElement("a");
        item.className = "header-search-item";
        item.href = `/product-detail-page.html?id=${encodeURIComponent(p._id)}`;

        const img = document.createElement("img");
        img.src = p.images?.[0] || "/images/image/no-image.png";
        img.alt = p.name || "";

        const meta = document.createElement("div");
        meta.className = "header-search-meta";

        const title = document.createElement("span");
        title.className = "header-search-name";
        title.textContent = p.name;

        const sub = document.createElement("span");
        sub.className = "header-search-sub";
        sub.textContent = `${p.category || "Jewellery"} • ₹${getSellingPrice(p).toLocaleString("en-IN")}`;

        meta.append(title, sub);
        item.append(img, meta);
        dropdown.appendChild(item);
      });

      dropdown.style.display = "block";
    }

    async function handleSearchInput() {
      const keyword = input.value.trim();
      if (clearBtn) {
        clearBtn.style.display = keyword ? "inline-flex" : "none";
      }

      const pageSearchInput = document.getElementById("searchInput");
      if (pageSearchInput && pageSearchInput.value !== input.value) {
        pageSearchInput.value = input.value;
        pageSearchInput.dispatchEvent(new Event("input"));
        const pageSuggestions = document.getElementById("searchSuggestions");
        if (pageSuggestions) pageSuggestions.style.display = "none";
      }

      if (!keyword) {
        dropdown.style.display = "none";
        return;
      }

      const products = await getProducts();
      const lower = keyword.toLowerCase();
      const matches = products.filter(
        (p) =>
          (p.name || "").toLowerCase().includes(lower) ||
          (p.category || "").toLowerCase().includes(lower)
      );

      renderDropdown(matches, keyword);
    }

    input.addEventListener("focus", () => {
      getProducts();
      if (input.value.trim()) {
        handleSearchInput();
      }
    });

    input.addEventListener("input", handleSearchInput);

    input.addEventListener("keydown", async (e) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        return;
      }

      if (e.key !== "Enter") return;
      e.preventDefault();
      const keyword = input.value.trim();
      if (!keyword) return;

      dropdown.style.display = "none";

      const productsSection = document.getElementById("products-section");
      if (productsSection && typeof window.showProducts === "function") {
        const products = await getProducts();
        const lower = keyword.toLowerCase();
        const filtered = products.filter(
          (p) =>
            (p.name || "").toLowerCase().includes(lower) ||
            (p.category || "").toLowerCase().includes(lower)
        );
        window.showProducts(filtered);
        productsSection.scrollIntoView({ behavior: "smooth" });
      } else {
        window.location.href = `/?search=${encodeURIComponent(keyword)}`;
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        input.value = "";
        clearBtn.style.display = "none";
        dropdown.style.display = "none";

        const pageSearchInput = document.getElementById("searchInput");
        if (pageSearchInput) {
          pageSearchInput.value = "";
          pageSearchInput.dispatchEvent(new Event("input"));
          const pageSuggestions = document.getElementById("searchSuggestions");
          if (pageSuggestions) pageSuggestions.style.display = "none";
        }

        input.focus();
      });
    }

    if (searchToggle && wrap) {
      searchToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !wrap.classList.contains("is-open");
        setSearchOpen(willOpen);
        if (willOpen) {
          if (typeof window.closeMenu === "function") {
            window.closeMenu();
          }
          getProducts();
          if (input.value.trim()) {
            handleSearchInput();
          }
          setTimeout(() => input.focus(), 60);
        }
      });
    }

    const menuToggle = document.querySelector(".menu-toggle");
    if (menuToggle) {
      menuToggle.addEventListener("click", () => {
        setSearchOpen(false);
      });
    }

    document.addEventListener("click", (e) => {
      if (wrap && !wrap.contains(e.target)) {
        setSearchOpen(false);
      }
    });
  }

  window.requireCustomerLogin = function () {
    const token = localStorage.getItem("userToken");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (token && user && user._id) {
      return true;
    }
    try {
      sessionStorage.setItem(
        "postLoginRedirect",
        window.location.pathname + window.location.search,
      );
    } catch {
      // Ignore sessionStorage restrictions
    }
    window.location.href = "/pages/login.html";
    return false;
  };

  function syncStoreFloatingCounts() {
    let cart = [];
    let wishlist = [];
    try {
      cart = JSON.parse(localStorage.getItem("cart") || "[]");
    } catch {
      cart = [];
    }
    try {
      wishlist = JSON.parse(localStorage.getItem("wishlist") || "[]");
    } catch {
      wishlist = [];
    }

    const totalCart = Array.isArray(cart)
      ? cart.reduce((sum, item) => sum + Number(item.qty || item.quantity || 1), 0)
      : 0;
    const totalWishlist = Array.isArray(wishlist) ? wishlist.length : 0;

    const floatingWishLink = document.querySelector(".floating-icons .wishlist-btn");
    if (floatingWishLink && !document.getElementById("wishlistCount")) {
      const span = document.createElement("span");
      span.id = "wishlistCount";
      span.textContent = "0";
      floatingWishLink.appendChild(span);
    }

    const cartCountEl = document.getElementById("cartCount");
    if (cartCountEl) cartCountEl.textContent = totalCart;

    const cartBadgeEl = document.getElementById("cartBadge");
    if (cartBadgeEl) cartBadgeEl.textContent = totalCart;

    const wishCountEl = document.getElementById("wishlistCount");
    if (wishCountEl) wishCountEl.textContent = totalWishlist;

    const wishBadgeEl = document.getElementById("wishlistBadge");
    if (wishBadgeEl) wishBadgeEl.textContent = totalWishlist;
  }

  window.syncStoreFloatingCounts = syncStoreFloatingCounts;

  if (!window.__bellaStorageCountHooked && typeof Storage !== "undefined") {
    window.__bellaStorageCountHooked = true;
    const origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      origSetItem.call(this, key, value);
      if (this === localStorage && (key === "wishlist" || key === "cart")) {
        syncStoreFloatingCounts();
      }
    };
    window.addEventListener("storage", (e) => {
      if (e.key === "wishlist" || e.key === "cart") {
        syncStoreFloatingCounts();
      }
    });
  }

  function loadAiChatWidget() {
    if (window.location.pathname.includes("/admin")) return;
    if (document.querySelector('script[src*="/js/ai-chat.js"]')) return;
    const s = document.createElement("script");
    s.src = "/js/ai-chat.js?v=20261203a";
    s.defer = true;
    document.body.appendChild(s);
  }

  function loadSignupPopup() {
    if (window.location.pathname.includes("/admin")) return;
    if (document.querySelector('script[src*="/js/signup-popup.js"]')) return;
    const s = document.createElement("script");
    s.src = "/js/signup-popup.js?v=20261212b";
    s.defer = true;
    document.body.appendChild(s);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initHeaderActions();
      syncStoreFloatingCounts();
      loadAiChatWidget();
      loadSignupPopup();
    });
  } else {
    initHeaderActions();
    syncStoreFloatingCounts();
    loadAiChatWidget();
    loadSignupPopup();
  }
})();
