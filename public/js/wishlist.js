/* ===================================================================== */
/* BELLA SEVEN — PROFESSIONAL WISHLIST PAGE LOGIC                        */
/* ===================================================================== */

let wishlist = readStorageArray("wishlist");
let cart = readStorageArray("cart");
let toastTimer = null;

const FALLBACK_IMG = "/images/image/no-image.png";

function readStorageArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSellingPrice(product) {
  const original = Number(product.price) || 0;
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

function getDiscountPercent(product) {
  const original = Number(product.price) || 0;
  const selling = getSellingPrice(product);
  if (original > 0 && selling > 0 && selling < original) {
    return Math.round(((original - selling) / original) * 100);
  }
  return 0;
}

function formatINR(num) {
  const val = Number(num);
  if (!Number.isFinite(val)) return "₹0";
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

function getProductId(item) {
  return item?._id || item?.productId || "";
}

function getProductImage(item) {
  if (Array.isArray(item?.images) && item.images.find(Boolean)) {
    return item.images.find(Boolean);
  }
  return item?.image || FALLBACK_IMG;
}

function getCraftText(item) {
  const details = item?.details || {};
  const candidates = [details.plating, details.stone, details.finish, details.material];
  for (const raw of candidates) {
    const val = typeof raw === "string" ? raw.trim() : "";
    if (val && val.length >= 2 && val.length <= 28) return val;
  }
  return "";
}

function getCartQtyForId(pid) {
  if (!pid) return 0;
  const found = cart.find((c) => getProductId(c) === pid);
  return found ? Number(found.qty || found.quantity || 1) : 0;
}

function isOutOfStock(item) {
  return (
    item &&
    item.stock !== undefined &&
    item.stock !== null &&
    item.stock !== "" &&
    Number(item.stock) <= 0
  );
}

function showToast(message, showCartLink = false) {
  const el = document.getElementById("wlToast");
  if (!el) return;

  el.innerHTML = showCartLink
    ? `<i class="fa-solid fa-circle-check"></i><span>${escapeHtml(
        message
      )}</span><a href="/cart.html" class="wl-toast-link">View Cart</a>`
    : `<i class="fa-solid fa-circle-check"></i><span>${escapeHtml(
        message
      )}</span>`;

  el.classList.add("is-show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("is-show");
  }, 3200);
}

function updateToolbar() {
  const toolbar = document.getElementById("wlToolbar");
  const countEl = document.getElementById("wlCountText");
  const totalEl = document.getElementById("wlTotalValue");
  if (!toolbar) return;

  if (wishlist.length === 0) {
    toolbar.style.display = "none";
    return;
  }

  toolbar.style.display = "flex";
  if (countEl) {
    countEl.textContent = `${wishlist.length} Saved ${
      wishlist.length === 1 ? "Piece" : "Pieces"
    }`;
  }
  if (totalEl) {
    const sum = wishlist.reduce((acc, item) => acc + getSellingPrice(item), 0);
    totalEl.innerHTML = `Est. Total: <strong>${formatINR(sum)}</strong>`;
  }
}

function renderEmptyState(container) {
  container.innerHTML = `
    <div class="wl-empty">
      <div class="wl-empty-icon">
        <i class="fa-regular fa-heart"></i>
      </div>
      <h2>Your wishlist is waiting</h2>
      <p>
        Save your favourite handcrafted Bella Seven pieces here to compare,
        revisit, or move to your bag anytime.
      </p>
      <div class="wl-empty-actions">
        <a href="/shop.html" class="wl-empty-cta-primary">
          <i class="fa-solid fa-store"></i>
          Explore Collection
        </a>
        <a href="/#best-sellers" class="wl-empty-cta-secondary">
          <i class="fa-solid fa-sparkles"></i>
          Best Sellers
        </a>
      </div>
    </div>
  `;
}

function loadWishlist(syncFromStorage = true) {
  if (syncFromStorage) {
    wishlist = readStorageArray("wishlist");
  }
  cart = readStorageArray("cart");

  const container = document.getElementById("wishlistContainer");
  if (!container) return;
  container.innerHTML = "";

  updateToolbar();

  if (wishlist.length === 0) {
    renderEmptyState(container);
    return;
  }

  wishlist.forEach((item, index) => {
    const pid = getProductId(item);
    const detailHref = pid
      ? `/product-detail-page.html?id=${encodeURIComponent(pid)}`
      : "#";
    const imgSrc = getProductImage(item);
    const selling = getSellingPrice(item);
    const original = Number(item.price) || selling;
    const discountPct = getDiscountPercent(item);
    const outOfStock = isOutOfStock(item);
    const stockNum =
      item.stock !== undefined && item.stock !== null && item.stock !== ""
        ? Number(item.stock)
        : null;
    const isLowStock =
      !outOfStock && stockNum !== null && Number.isFinite(stockNum) && stockNum <= 3;
    const inCartQty = getCartQtyForId(pid);
    const craft = getCraftText(item);

    const badges = [];
    if (outOfStock) {
      badges.push('<span class="wl-badge wl-badge-oos">Out of Stock</span>');
    } else {
      if (item.isNewArrival) {
        badges.push('<span class="wl-badge wl-badge-new">New</span>');
      } else if (item.isBestSeller) {
        badges.push('<span class="wl-badge wl-badge-best">Bestseller</span>');
      }
      if (discountPct > 0) {
        badges.push(`<span class="wl-badge wl-badge-off">${discountPct}% Off</span>`);
      }
    }

    const metaParts = [];
    if (craft) metaParts.push(`<span>${escapeHtml(craft)}</span>`);
    if (outOfStock) {
      metaParts.push('<span class="wl-stock-out">Sold out</span>');
    } else if (isLowStock) {
      metaParts.push(
        `<span class="wl-stock-low">Only ${stockNum} left</span>`
      );
    }
    if (inCartQty > 0) {
      metaParts.push(
        `<span class="wl-in-cart-note"><i class="fa-solid fa-check"></i>In cart (${inCartQty})</span>`
      );
    }

    const card = document.createElement("article");
    card.className = "wl-card";
    card.dataset.index = String(index);

    card.innerHTML = `
      <div class="wl-card-media">
        ${badges.length ? `<div class="wl-badges">${badges.join("")}</div>` : ""}
        <button
          type="button"
          class="wl-remove-btn"
          title="Remove from wishlist"
          aria-label="Remove ${escapeHtml(item.name || "item")} from wishlist"
          onclick="removeItem(${index}, this)"
        >
          <i class="fa-solid fa-xmark"></i>
        </button>
        <a href="${escapeHtml(detailHref)}" class="wl-card-media-link">
          <img
            src="${escapeHtml(imgSrc)}"
            alt="${escapeHtml(item.name || "Bella Seven Jewellery")}"
            class="wl-card-img"
            loading="lazy"
            onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"
          />
        </a>
      </div>

      <div class="wl-card-body">
        <p class="wl-card-category">${escapeHtml(item.category || "Bella Seven")}</p>
        <a href="${escapeHtml(detailHref)}" class="wl-card-title-link">
          <h3 class="wl-card-title">${escapeHtml(item.name || "Jewellery Piece")}</h3>
        </a>

        <div class="wl-price-row">
          <span class="wl-price-now">${formatINR(selling)}</span>
          ${
            discountPct > 0
              ? `<span class="wl-price-mrp">${formatINR(original)}</span>
                 <span class="wl-price-save">${discountPct}% off</span>`
              : ""
          }
        </div>

        <div class="wl-card-meta">${metaParts.join("")}</div>

        <button
          type="button"
          class="wl-add-btn"
          ${outOfStock ? "disabled" : `onclick="addToCart(${index})"`}
        >
          <i class="fa-solid ${outOfStock ? "fa-ban" : "fa-bag-shopping"}"></i>
          <span>${
            outOfStock
              ? "Out of Stock"
              : inCartQty > 0
              ? "Add One More"
              : "Add to Cart"
          }</span>
        </button>
      </div>
    `;

    container.appendChild(card);
  });
}

function addItemToCartState(item) {
  const pid = getProductId(item);
  const sellingPrice = getSellingPrice(item);
  const existing = cart.find((c) => getProductId(c) === pid);

  if (existing) {
    existing.qty = Number(existing.qty || existing.quantity || 1) + 1;
    existing.price = sellingPrice;
    existing.originalPrice = Number(item.price) || sellingPrice;
  } else {
    cart.push({
      _id: pid,
      name: item.name,
      price: sellingPrice,
      originalPrice: Number(item.price) || sellingPrice,
      image: getProductImage(item),
      qty: 1,
    });
  }
}

function addToCart(index) {
  if (
    typeof window.requireCustomerLogin === "function" &&
    !window.requireCustomerLogin()
  ) {
    return;
  }
  const item = wishlist[index];
  if (!item || isOutOfStock(item)) return;

  addItemToCartState(item);
  localStorage.setItem("cart", JSON.stringify(cart));
  loadWishlist(false);
  showToast(`${item.name || "Item"} added to your cart`, true);
}

function moveAllToCart() {
  if (
    typeof window.requireCustomerLogin === "function" &&
    !window.requireCustomerLogin()
  ) {
    return;
  }

  let addedCount = 0;
  let skippedCount = 0;

  wishlist.forEach((item) => {
    if (isOutOfStock(item)) {
      skippedCount += 1;
      return;
    }
    addItemToCartState(item);
    addedCount += 1;
  });

  if (addedCount > 0) {
    localStorage.setItem("cart", JSON.stringify(cart));
    loadWishlist(false);
    const msg =
      skippedCount > 0
        ? `Moved ${addedCount} ${
            addedCount === 1 ? "piece" : "pieces"
          } to cart (${skippedCount} out of stock skipped)`
        : `Moved ${addedCount} ${
            addedCount === 1 ? "piece" : "pieces"
          } to your cart`;
    showToast(msg, true);
  } else if (skippedCount > 0) {
    showToast("Saved pieces are currently out of stock", false);
  }
}

function removeItem(index, btnEl) {
  const card = btnEl?.closest(".wl-card");
  const itemName = wishlist[index]?.name || "Item";

  const commitRemove = () => {
    wishlist.splice(index, 1);
    localStorage.setItem("wishlist", JSON.stringify(wishlist));
    loadWishlist(false);
    showToast(`Removed ${itemName} from wishlist`, false);
  };

  if (card) {
    card.classList.add("is-removing");
    setTimeout(commitRemove, 220);
  } else {
    commitRemove();
  }
}

function openClearConfirm() {
  const modal = document.getElementById("wlConfirmModal");
  if (!modal) return;
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
}

function closeClearConfirm() {
  const modal = document.getElementById("wlConfirmModal");
  if (!modal) return;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
}

function confirmClearWishlist() {
  wishlist = [];
  localStorage.setItem("wishlist", JSON.stringify(wishlist));
  closeClearConfirm();
  loadWishlist();
  showToast("Wishlist cleared", false);
}

// Enrich localStorage wishlist items with live catalog metadata (price, stock, badges, category)
async function enrichWishlistFromCatalog() {
  if (!wishlist.length) return;
  try {
    const res = await fetch("/api/products");
    if (!res.ok) return;
    const products = await res.json();
    if (!Array.isArray(products) || !products.length) return;

    const byId = new Map(products.map((p) => [String(p._id), p]));
    let changed = false;

    wishlist = wishlist.map((item) => {
      const pid = String(getProductId(item));
      const fresh = byId.get(pid);
      if (!fresh) return item;
      changed = true;
      return {
        ...item,
        _id: fresh._id,
        name: fresh.name || item.name,
        price: fresh.price,
        discountPrice: fresh.discountPrice,
        category: fresh.category || item.category,
        stock: fresh.stock,
        isNewArrival: Boolean(fresh.isNewArrival),
        isBestSeller: Boolean(fresh.isBestSeller),
        details: fresh.details || item.details,
        images: Array.isArray(fresh.images) && fresh.images.length ? fresh.images : item.images,
        image:
          (Array.isArray(fresh.images) && fresh.images.find(Boolean)) ||
          fresh.image ||
          item.image,
      };
    });

    if (changed) {
      loadWishlist(false);
    }
  } catch {
    // Gracefully keep localStorage data if catalog fetch fails
  }
}

document.addEventListener("click", (e) => {
  const modal = document.getElementById("wlConfirmModal");
  if (modal && modal.classList.contains("is-open") && e.target === modal) {
    closeClearConfirm();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeClearConfirm();
  }
});

loadWishlist();
enrichWishlistFromCatalog();
