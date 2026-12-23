/* ===================================================================== */
/* BELLA SEVEN — PROFESSIONAL SHOPPING BAG LOGIC                         */
/* ===================================================================== */

const FALLBACK_IMG = "/images/image/no-image.png";
let cart = readArray("cart").map((item) => ({
  ...item,
  qty: Math.max(1, Number(item.qty || item.quantity || 1)),
  originalPrice: Number(item.originalPrice ?? item.price) || 0,
  price: Number(item.price) || 0,
}));
let pendingRemoveIndex = null;
let cartToastTimer = null;

function readArray(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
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

function formatINR(num) {
  const val = Number(num);
  if (!Number.isFinite(val)) return "₹0";
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

function getSellingPrice(product) {
  const originalPrice = Number(product.price) || 0;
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

function getProductId(item) {
  return item?._id || item?.productId || "";
}

function getItemImage(item) {
  if (item?.image) return item.image;
  if (Array.isArray(item?.images) && item.images.find(Boolean)) {
    return item.images.find(Boolean);
  }
  return FALLBACK_IMG;
}

function showCartToast(message, linkHref = "", linkLabel = "") {
  const el = document.getElementById("cartToast");
  if (!el) return;

  el.innerHTML =
    linkHref && linkLabel
      ? `<i class="fa-solid fa-circle-check"></i><span>${escapeHtml(
          message
        )}</span><a href="${escapeHtml(
          linkHref
        )}" class="cart-toast-link">${escapeHtml(linkLabel)}</a>`
      : `<i class="fa-solid fa-circle-check"></i><span>${escapeHtml(
          message
        )}</span>`;

  el.classList.add("is-show");
  if (cartToastTimer) clearTimeout(cartToastTimer);
  cartToastTimer = setTimeout(() => {
    el.classList.remove("is-show");
  }, 3000);
}

// Reset stale coupon when cart changed since last visit
(function syncCouponState() {
  const lastCart = localStorage.getItem("lastCartState");
  const currentJson = JSON.stringify(cart);
  if (lastCart && lastCart !== currentJson) {
    localStorage.removeItem("discount");
    localStorage.removeItem("coupon");
    localStorage.removeItem("couponCode");
  }
  localStorage.setItem("lastCartState", currentJson);
})();

function renderEmptyCart(container) {
  const layout = document.getElementById("cartLayout");
  const listHeader = document.getElementById("cartListHeader");
  const summaryAside = document.getElementById("cartSummaryAside");

  if (layout) layout.classList.add("is-empty");
  if (listHeader) listHeader.style.display = "none";
  if (summaryAside) summaryAside.style.display = "none";

  container.innerHTML = `
    <div class="empty-cart">
      <div class="empty-cart-box">
        <div class="empty-cart-icon">
          <i class="fa-solid fa-bag-shopping"></i>
        </div>
        <h2>Your bag is empty</h2>
        <p>Timeless handcrafted Bella Seven pieces are waiting to be discovered.</p>
        <div class="empty-cart-actions">
          <a href="/shop.html" class="empty-cta-primary">
            <i class="fa-solid fa-store"></i>
            Explore Collection
          </a>
          <a href="/wishlist.html" class="empty-cta-secondary">
            <i class="fa-regular fa-heart"></i>
            View Wishlist
          </a>
        </div>
      </div>
      <div id="emptyBestSellersWrap"></div>
    </div>
  `;

  fetch("/api/products")
    .then((res) => (res.ok ? res.json() : []))
    .then((products) => {
      if (!Array.isArray(products) || !products.length) return;
      const wrap = document.getElementById("emptyBestSellersWrap");
      if (!wrap) return;
      const best = products.filter((p) => p.isBestSeller).slice(0, 3);
      const picks = best.length ? best : products.slice(0, 3);

      wrap.innerHTML = `
        <h3 class="empty-title">You May Also Love</h3>
        <div class="empty-products">
          ${picks
            .map(
              (p) => `
              <div class="empty-card">
                <a href="/product-detail-page.html?id=${encodeURIComponent(p._id)}">
                  <img
                    src="${escapeHtml(getItemImage(p))}"
                    alt="${escapeHtml(p.name || "Jewellery")}"
                    onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"
                  />
                  <h4>${escapeHtml(p.name)}</h4>
                </a>
                <p>${formatINR(getSellingPrice(p))}</p>
                <button type="button" onclick="addFromEmpty('${escapeHtml(p._id)}')">
                  Add to Bag
                </button>
              </div>
            `
            )
            .join("")}
        </div>
      `;
    })
    .catch(() => {});
}

function showCart() {
  const container = document.getElementById("cartItems");
  const layout = document.getElementById("cartLayout");
  const listHeader = document.getElementById("cartListHeader");
  const countLabel = document.getElementById("cartItemCountLabel");
  const summaryAside = document.getElementById("cartSummaryAside");
  const subtotalLabel = document.getElementById("summarySubtotalLabel");
  const subtotalEl = document.getElementById("summarySubtotal");
  const savingsRow = document.getElementById("summarySavingsRow");
  const savingsEl = document.getElementById("summarySavings");
  const totalEl = document.getElementById("total");

  if (!container) return;
  container.innerHTML = "";

  if (cart.length === 0) {
    renderEmptyCart(container);
    if (totalEl) totalEl.textContent = "₹0";
    return;
  }

  if (layout) layout.classList.remove("is-empty");
  if (listHeader) listHeader.style.display = "flex";
  if (summaryAside) summaryAside.style.display = "block";

  let total = 0;
  let mrpTotal = 0;
  let totalQty = 0;

  cart.forEach((item, index) => {
    const qty = Math.max(1, Number(item.qty || 1));
    const unitPrice = Number(item.price) || 0;
    const unitMrp = Math.max(unitPrice, Number(item.originalPrice) || unitPrice);
    const lineTotal = unitPrice * qty;
    const lineSaving = (unitMrp - unitPrice) * qty;
    const discountPct =
      unitMrp > unitPrice ? Math.round(((unitMrp - unitPrice) / unitMrp) * 100) : 0;

    total += lineTotal;
    mrpTotal += unitMrp * qty;
    totalQty += qty;

    const pid = getProductId(item);
    const detailHref = pid
      ? `/product-detail-page.html?id=${encodeURIComponent(pid)}`
      : "#";

    const card = document.createElement("article");
    card.className = "cart-card";
    card.dataset.index = String(index);

    card.innerHTML = `
      <a href="${escapeHtml(detailHref)}" class="cart-thumb-link">
        <img
          src="${escapeHtml(getItemImage(item))}"
          alt="${escapeHtml(item.name || "Bella Seven Jewellery")}"
          class="cart-product-img"
          onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"
        />
      </a>

      <div class="cart-info">
        ${
          item.category
            ? `<p class="cart-item-cat">${escapeHtml(item.category)}</p>`
            : ""
        }
        <a href="${escapeHtml(detailHref)}" class="cart-title-link">
          <h3>${escapeHtml(item.name || "Jewellery Piece")}</h3>
        </a>

        ${
          item.selectedColor
            ? `<span class="cart-shade-pill">Shade: ${escapeHtml(
                item.selectedColor
              )}</span>`
            : ""
        }

        <div class="cart-unit-price">
          <span class="cart-sale-price">${formatINR(unitPrice)}</span>
          ${
            discountPct > 0
              ? `<span class="cart-original-price">${formatINR(unitMrp)}</span>
                 <span class="cart-discount-badge">${discountPct}% OFF</span>`
              : ""
          }
        </div>

        <div class="cart-controls-row">
          <div class="cart-qty-stepper" aria-label="Quantity">
            <button
              type="button"
              class="cart-qty-btn"
              aria-label="Decrease quantity"
              onclick="dec(${index})"
            >−</button>
            <span class="cart-qty-val">${qty}</span>
            <button
              type="button"
              class="cart-qty-btn"
              aria-label="Increase quantity"
              onclick="inc(${index})"
            >+</button>
          </div>

          <button
            type="button"
            class="cart-text-action"
            onclick="moveToWishlist(${index})"
          >
            <i class="fa-regular fa-heart"></i>
            <span>Save for later</span>
          </button>

          <button
            type="button"
            class="cart-text-action is-remove"
            onclick="openRemoveConfirm(${index})"
          >
            <i class="fa-regular fa-trash-can"></i>
            <span>Remove</span>
          </button>
        </div>
      </div>

      <div class="cart-line-total-col">
        <span class="cart-line-total-label">Total</span>
        <span class="cart-line-total-value">${formatINR(lineTotal)}</span>
        ${
          lineSaving > 0
            ? `<span class="cart-line-saved">Saved ${formatINR(lineSaving)}</span>`
            : ""
        }
      </div>
    `;

    container.appendChild(card);
  });

  const totalSavings = Math.max(0, mrpTotal - total);

  if (countLabel) {
    countLabel.textContent = `${totalQty} ${
      totalQty === 1 ? "Item" : "Items"
    } in your bag`;
  }
  if (subtotalLabel) {
    subtotalLabel.textContent = `Subtotal (${totalQty} ${
      totalQty === 1 ? "item" : "items"
    })`;
  }
  if (subtotalEl) subtotalEl.textContent = formatINR(mrpTotal);

  if (savingsRow && savingsEl) {
    if (totalSavings > 0) {
      savingsRow.style.display = "flex";
      savingsEl.textContent = `−${formatINR(totalSavings)}`;
    } else {
      savingsRow.style.display = "none";
    }
  }

  if (totalEl) totalEl.textContent = formatINR(total);
}

function save() {
  localStorage.setItem("cart", JSON.stringify(cart));
  localStorage.setItem("lastCartState", JSON.stringify(cart));
  localStorage.removeItem("discount");
  localStorage.removeItem("coupon");
  localStorage.removeItem("couponCode");
  showCart();
  updateCartSidebarBadges();
}

function inc(i) {
  if (!cart[i]) return;
  cart[i].qty = Number(cart[i].qty || 1) + 1;
  save();
}

function dec(i) {
  if (!cart[i]) return;
  if (Number(cart[i].qty || 1) > 1) {
    cart[i].qty = Number(cart[i].qty) - 1;
    save();
  }
}

function openRemoveConfirm(index) {
  pendingRemoveIndex = index;
  const item = cart[index];
  const modal = document.getElementById("cartConfirmModal");
  const textEl = document.getElementById("cartConfirmText");
  if (textEl && item?.name) {
    textEl.textContent = `Remove "${item.name}" from your shopping bag? You can also save it to your wishlist for later.`;
  }
  if (modal) {
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }
}

function closeRemoveConfirm() {
  pendingRemoveIndex = null;
  const modal = document.getElementById("cartConfirmModal");
  if (modal) {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }
}

function confirmRemoveItem() {
  if (pendingRemoveIndex === null || !cart[pendingRemoveIndex]) {
    closeRemoveConfirm();
    return;
  }
  const index = pendingRemoveIndex;
  const itemName = cart[index]?.name || "Item";
  const card = document.querySelector(`.cart-card[data-index="${index}"]`);
  closeRemoveConfirm();

  const commit = () => {
    cart.splice(index, 1);
    save();
    showCartToast(`Removed ${itemName} from your bag`);
  };

  if (card) {
    card.classList.add("is-removing");
    setTimeout(commit, 200);
  } else {
    commit();
  }
}

function moveToWishlist(index) {
  const item = cart[index];
  if (!item) return;

  const pid = getProductId(item);
  const wishlist = readArray("wishlist");
  if (!wishlist.some((w) => getProductId(w) === pid)) {
    wishlist.push({
      _id: pid,
      name: item.name,
      price: Number(item.originalPrice || item.price),
      discountPrice:
        Number(item.price) < Number(item.originalPrice)
          ? Number(item.price)
          : null,
      image: getItemImage(item),
      category: item.category || "",
    });
    localStorage.setItem("wishlist", JSON.stringify(wishlist));
  }

  const card = document.querySelector(`.cart-card[data-index="${index}"]`);
  const commit = () => {
    cart.splice(index, 1);
    save();
    showCartToast(`${item.name || "Item"} moved to wishlist`, "/wishlist.html", "View Wishlist");
  };

  if (card) {
    card.classList.add("is-removing");
    setTimeout(commit, 200);
  } else {
    commit();
  }
}

async function addFromEmpty(id) {
  try {
    const res = await fetch("/api/products");
    const products = await res.json();
    const product = products.find((p) => p._id === id);
    if (!product) return;

    const existing = cart.find((item) => getProductId(item) === id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        _id: product._id,
        name: product.name,
        price: getSellingPrice(product),
        originalPrice: Number(product.price) || getSellingPrice(product),
        category: product.category || "",
        image: getItemImage(product),
        qty: 1,
      });
    }
    save();
    showCartToast(`${product.name} added to your bag`);
  } catch {
    showCartToast("Could not add item. Please try again.");
  }
}

// Enrich cart items with live catalog category & MRP without overwriting user qty/shade
async function enrichCartFromCatalog() {
  if (!cart.length) return;
  try {
    const res = await fetch("/api/products");
    if (!res.ok) return;
    const products = await res.json();
    if (!Array.isArray(products) || !products.length) return;

    const byId = new Map(products.map((p) => [String(p._id), p]));
    let changed = false;

    cart = cart.map((item) => {
      const fresh = byId.get(String(getProductId(item)));
      if (!fresh) return item;
      changed = true;
      return {
        ...item,
        category: fresh.category || item.category || "",
        originalPrice: Math.max(Number(fresh.price) || 0, Number(item.price) || 0),
      };
    });

    if (changed) {
      showCart();
    }
  } catch {
    // Gracefully keep localStorage data
  }
}

// Sidebar & Header Helpers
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
  window.location.href = "/pages/login.html";
}

function initCartSidebarAuth() {
  let currentUser = null;
  try {
    currentUser = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    currentUser = null;
  }

  const authArea = document.getElementById("authArea");
  const authActionArea = document.getElementById("authActionArea");

  if (authArea) {
    authArea.innerHTML = `
      <div class="${currentUser ? "user-profile" : "guest-profile"}">
        <div class="user-avatar"><i class="fa-solid fa-user"></i></div>
        <div class="user-details">
          <h3>${escapeHtml(currentUser?.name || "Bella User")}</h3>
          <p>${escapeHtml(currentUser?.email || currentUser?.phone || "")}</p>
        </div>
      </div>
    `;
  }

  if (authActionArea) {
    authActionArea.innerHTML = currentUser
      ? `<a href="#" onclick="logout(); return false;"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>`
      : `<a href="/pages/login.html" data-page="login"><i class="fa-solid fa-right-to-bracket"></i> Login</a>`;
  }
}

function updateCartSidebarBadges() {
  const currentCart = readArray("cart");
  const wishlist = readArray("wishlist");
  const totalQty = currentCart.reduce(
    (sum, item) => sum + Number(item.qty || item.quantity || 1),
    0
  );
  const cartBadge = document.getElementById("cartBadge");
  if (cartBadge) cartBadge.textContent = totalQty;
  const wishlistBadge = document.getElementById("wishlistBadge");
  if (wishlistBadge) wishlistBadge.textContent = wishlist.length;
}

function syncCartHeaderOffset() {
  const nav = document.querySelector(".navbar");
  const offerBar = document.getElementById("homepageOfferBar");
  const mainEl = document.getElementById("cartMain");
  if (!nav || !mainEl) return;

  const navHeight = nav.getBoundingClientRect().height || 76;
  const offerVisible =
    offerBar && window.getComputedStyle(offerBar).display !== "none";
  const offerHeight = offerVisible
    ? offerBar.getBoundingClientRect().height || 30
    : 0;
  mainEl.style.paddingTop = `${Math.round(navHeight + offerHeight + 24)}px`;
}

document.addEventListener("click", (e) => {
  const modal = document.getElementById("cartConfirmModal");
  if (modal && modal.classList.contains("is-open") && e.target === modal) {
    closeRemoveConfirm();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeRemoveConfirm();
  }
});

initCartSidebarAuth();
updateCartSidebarBadges();
syncCartHeaderOffset();

const cartOfferBar = document.getElementById("homepageOfferBar");
if (cartOfferBar && typeof MutationObserver !== "undefined") {
  new MutationObserver(syncCartHeaderOffset).observe(cartOfferBar, {
    attributes: true,
    attributeFilter: ["style", "class"],
  });
}
window.addEventListener("resize", syncCartHeaderOffset);
window.addEventListener("load", syncCartHeaderOffset);

showCart();
enrichCartFromCatalog();
