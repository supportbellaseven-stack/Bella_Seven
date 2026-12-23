(function () {
  function getCollectionSellingPrice(product) {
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

  function toggleStripWishlist(btn, product) {
    if (typeof window.requireCustomerLogin === "function" && !window.requireCustomerLogin()) {
      return;
    }
    if (!localStorage.getItem("userToken") || !localStorage.getItem("user")) {
      window.location.href = "/pages/login.html";
      return;
    }
    const list = JSON.parse(localStorage.getItem("wishlist") || "[]");
    const idx = list.findIndex((item) => item && item._id === product._id);
    if (idx !== -1) {
      list.splice(idx, 1);
      btn.classList.remove("active");
      btn.textContent = "♡";
    } else {
      list.push(product);
      btn.classList.add("active");
      btn.textContent = "♥";
    }
    localStorage.setItem("wishlist", JSON.stringify(list));
    if (typeof window.syncStoreFloatingCounts === "function") {
      window.syncStoreFloatingCounts();
    }
    if (typeof window.loadWishlist === "function") {
      window.loadWishlist();
    }
  }

  function createCollectionCard(product) {
    if (window.BellaProductCard && typeof window.BellaProductCard.create === "function") {
      return window.BellaProductCard.create(product, {
        hideQuickAdd: true,
        onToggleWishlist: toggleStripWishlist,
      });
    }

    const card = document.createElement("a");
    card.className = "collection-card";
    card.href = `/product-detail-page.html?id=${encodeURIComponent(product._id)}`;
    card.textContent = product.name || "";
    return card;
  }

  async function initOurCollectionStrip() {
    const container = document.getElementById("ourCollectionSection");
    if (!container) return;

    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      const products = Array.isArray(data) ? data : [];
      if (products.length === 0) {
        container.style.display = "none";
        return;
      }

      container.className = "our-collection-section";
      container.replaceChildren();

      const header = document.createElement("div");
      header.className = "our-collection-header";

      const titleGroup = document.createElement("div");
      const eyebrow = document.createElement("div");
      eyebrow.className = "our-collection-eyebrow";
      eyebrow.textContent = "BELLA SEVEN SIGNATURE";
      const heading = document.createElement("h2");
      heading.className = "our-collection-title";
      heading.textContent = "Our Collection";
      titleGroup.append(eyebrow, heading);

      const controls = document.createElement("div");
      controls.className = "our-collection-controls";

      const viewAll = document.createElement("a");
      viewAll.className = "collection-view-all";
      viewAll.href = "/shop.html";
      viewAll.textContent = "View All →";

      const prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "collection-nav-btn";
      prevBtn.setAttribute("aria-label", "Scroll collection left");
      prevBtn.textContent = "‹";

      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "collection-nav-btn";
      nextBtn.setAttribute("aria-label", "Scroll collection right");
      nextBtn.textContent = "›";

      controls.append(viewAll, prevBtn, nextBtn);
      header.append(titleGroup, controls);

      const rail = document.createElement("div");
      rail.className = "our-collection-rail";
      products.forEach((p) => rail.appendChild(createCollectionCard(p)));

      container.append(header, rail);

      prevBtn.addEventListener("click", () => {
        rail.scrollBy({ left: -280, behavior: "smooth" });
      });

      nextBtn.addEventListener("click", () => {
        if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8) {
          rail.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          rail.scrollBy({ left: 280, behavior: "smooth" });
        }
      });

      // Gentle auto-scroll left -> right when cards overflow, paused on hover
      let paused = false;
      rail.addEventListener("mouseenter", () => (paused = true));
      rail.addEventListener("mouseleave", () => (paused = false));
      rail.addEventListener("touchstart", () => (paused = true), {
        passive: true,
      });
      rail.addEventListener("touchend", () => (paused = false));

      setInterval(() => {
        if (paused || rail.scrollWidth <= rail.clientWidth + 4) return;
        if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 6) {
          rail.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          rail.scrollBy({ left: 260, behavior: "smooth" });
        }
      }, 3600);
    } catch (err) {
      console.error("Our Collection load error:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", initOurCollectionStrip);
})();

