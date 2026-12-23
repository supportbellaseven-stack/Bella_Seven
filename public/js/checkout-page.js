// ================= USER & CART =================

let user = null;
let cart = [];

const userToken = localStorage.getItem("userToken");

try {
  user = JSON.parse(localStorage.getItem("user"));
} catch (error) {
  console.error("Invalid user data in localStorage:", error);
  localStorage.removeItem("user");
}

try {
  cart = JSON.parse(localStorage.getItem("cart")) || [];
} catch (error) {
  console.error("Invalid cart data in localStorage:", error);
  localStorage.removeItem("cart");
  cart = [];
}


// ================= CHECKOUT ACCESS PROTECTION =================

// Validate cart structure and items
if (
  !Array.isArray(cart) ||
  cart.length === 0 ||
  cart.some((item) =>
    !item ||
    typeof item._id !== "string" ||
    !item._id.trim() ||
    typeof item.name !== "string" ||
    !item.name.trim() ||
    !Number.isFinite(Number(item.price)) ||
    Number(item.price) < 0 ||
    !Number.isInteger(Number(item.qty)) ||
    Number(item.qty) <= 0
  )
) {
  alert("Your cart contains invalid items. Please review your cart.");
  window.location.replace("cart.html");
  throw new Error("Checkout stopped: invalid cart data.");
}

// Validate login session
if (!user || !userToken) {
  localStorage.removeItem("user");
  localStorage.removeItem("userToken");

  alert("Your session has expired. Please login again.");
  window.location.replace("pages/login.html");
  throw new Error("Checkout stopped: user session missing.");
}

const checkoutBackBtn = document.getElementById("checkoutBackBtn");
checkoutBackBtn?.addEventListener("click", () => {
  if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
    window.history.back();
  } else {
    window.location.href = "/cart.html";
  }
});

window.toggleMenu = function (e) {
  if (e) e.stopPropagation();
  document.getElementById("sidebar")?.classList.toggle("active");
  document.getElementById("overlay")?.classList.toggle("active");
};

window.closeMenu = function () {
  document.getElementById("sidebar")?.classList.remove("active");
  document.getElementById("overlay")?.classList.remove("active");
};

window.logout = function () {
  localStorage.removeItem("user");
  localStorage.removeItem("userToken");
  window.location.href = "/pages/login.html";
};

function initCheckoutNavbar() {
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
    authActionArea.innerHTML = user
      ? '<a href="#" onclick="logout(); return false;"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>'
      : '<a href="/pages/login.html" data-page="login"><i class="fa-solid fa-right-to-bracket"></i> Login</a>';
  }

  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
  const totalQty = cart.reduce((sum, item) => sum + Number(item.qty || 1), 0);
  const cartBadge = document.getElementById("cartBadge");
  if (cartBadge) cartBadge.textContent = totalQty;
  const wishlistBadge = document.getElementById("wishlistBadge");
  if (wishlistBadge) wishlistBadge.textContent = wishlist.length;
}

function syncCheckoutHeaderOffset() {
  const nav = document.querySelector(".navbar");
  const offerBar = document.getElementById("homepageOfferBar");
  const mainEl = document.getElementById("checkoutMain");
  if (!nav || !mainEl) return;

  const navHeight = nav.getBoundingClientRect().height || 76;
  const offerVisible =
    offerBar && window.getComputedStyle(offerBar).display !== "none";
  const offerHeight = offerVisible
    ? offerBar.getBoundingClientRect().height || 30
    : 0;
  mainEl.style.paddingTop = `${Math.round(navHeight + offerHeight + 24)}px`;
}

let ckToastTimer = null;
function showCheckoutToast(message, isError = false) {
  const el = document.getElementById("checkoutToast");
  if (!el) return;
  el.classList.toggle("is-error", Boolean(isError));
  el.innerHTML = `<i class="fa-solid ${
    isError ? "fa-circle-exclamation" : "fa-circle-check"
  }"></i><span></span>`;
  el.querySelector("span").textContent = message;
  el.classList.add("is-show");
  if (ckToastTimer) clearTimeout(ckToastTimer);
  ckToastTimer = setTimeout(() => {
    el.classList.remove("is-show");
  }, 3600);
}

function flagFieldError(el, message) {
  showCheckoutToast(message, true);
  if (!el) return;
  el.classList.add("is-field-error");
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  if (typeof el.focus === "function" && !el.disabled) {
    setTimeout(() => el.focus({ preventScroll: true }), 220);
  }
  const clearErr = () => el.classList.remove("is-field-error");
  el.addEventListener("input", clearErr, { once: true });
  el.addEventListener("change", clearErr, { once: true });
  setTimeout(clearErr, 4200);
}

function formatMoneyINR(num) {
  const val = Number(num);
  if (!Number.isFinite(val)) return "₹0.00";
  return `₹${val.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function setStatusTone(el, tone = "") {
  if (!el) return;
  el.classList.remove("is-verified", "is-error");
  if (tone === "verified") el.classList.add("is-verified");
  else if (tone === "error") el.classList.add("is-error");
}

initCheckoutNavbar();
syncCheckoutHeaderOffset();

const checkoutOfferBar = document.getElementById("homepageOfferBar");
if (checkoutOfferBar && typeof MutationObserver !== "undefined") {
  new MutationObserver(syncCheckoutHeaderOffset).observe(checkoutOfferBar, {
    attributes: true,
    attributeFilter: ["style", "class"],
  });
}
window.addEventListener("resize", syncCheckoutHeaderOffset);

// ================= SUMMARY ELEMENTS =================

const summaryContainer = document.getElementById("summary-items");
const subtotalEl = document.getElementById("subtotal");
const gstEl = document.getElementById("gst");
const discountEl = document.getElementById("discount");
const grandTotalEl = document.getElementById("grandTotal");

let paymentMethod = "COD";


// ==========================================
// BELLA SEVEN — PIN CODE VERIFICATION
// ==========================================

let verifiedPinData = null;

let pinVerificationRequestId = 0;

const pincodeInput = document.getElementById("pincode");
const verifyPincodeBtn = document.getElementById("verifyPincodeBtn");
const pincodeStatus = document.getElementById("pincodeStatus");
const localitySelect = document.getElementById("locality");
const districtInput = document.getElementById("district");
const stateInput = document.getElementById("state");

const fullnameInput = document.getElementById("fullname");
const mobileInput = document.getElementById("mobile");
const houseNumberInput = document.getElementById("houseNumber");
const streetInput = document.getElementById("street");
const landmarkInput = document.getElementById("landmark");
const additionalAddressInput = document.getElementById("address");

const toggleEditDetailsBtn = document.getElementById("toggleEditDetailsBtn");
const savedProfileBanner = document.getElementById("savedProfileBanner");
const savedProfileHeading = document.getElementById("savedProfileHeading");
const savedProfileSummary = document.getElementById("savedProfileSummary");
const saveProfileChangesBtn = document.getElementById("saveProfileChangesBtn");
const resetProfileDetailsBtn = document.getElementById("resetProfileDetailsBtn");
const profileSaveStatus = document.getElementById("profileSaveStatus");

let savedProfileSnapshot = null;
let isEditingDeliveryDetails = true;

const EDITABLE_PROFILE_FIELDS = [
  { el: fullnameInput, key: "name" },
  { el: mobileInput, key: "phone" },
  { el: pincodeInput, key: "pincode" },
  { el: houseNumberInput, key: "houseNumber" },
  { el: streetInput, key: "street" },
  { el: landmarkInput, key: "landmark" },
  { el: additionalAddressInput, key: "address" },
];

function normalizeIndianMobile(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

mobileInput?.addEventListener("input", () => {
  mobileInput.value = normalizeIndianMobile(mobileInput.value);
});

function setFieldLockState(editing) {
  isEditingDeliveryDetails = editing;

  EDITABLE_PROFILE_FIELDS.forEach(({ el }) => {
    if (!el) return;
    const hasValue = Boolean(el.value.trim());
    const shouldLock = !editing && hasValue;
    el.readOnly = shouldLock;
    el.classList.toggle("is-autofilled-readonly", shouldLock);
    el.title = shouldLock ? "Click 'Edit Details' to modify saved profile info" : "";
  });

  if (toggleEditDetailsBtn) {
    toggleEditDetailsBtn.style.display = savedProfileSnapshot ? "inline-flex" : "none";
    toggleEditDetailsBtn.textContent = editing ? "✓ Done Editing" : "✎ Edit Details";
    toggleEditDetailsBtn.classList.toggle("is-editing", editing);
  }
  if (saveProfileChangesBtn) {
    saveProfileChangesBtn.style.display = editing && savedProfileSnapshot ? "inline-block" : "none";
  }
  if (resetProfileDetailsBtn) {
    resetProfileDetailsBtn.style.display = editing && savedProfileSnapshot ? "inline-block" : "none";
  }
}

function showProfileStatus(msg) {
  if (!profileSaveStatus) return;
  profileSaveStatus.textContent = msg;
  profileSaveStatus.classList.toggle("is-visible", Boolean(msg));
}

function applyProfileToCheckoutForm(profileData, { runPinVerify = true } = {}) {
  if (!profileData) return;
  const resolvedStreet =
    (profileData.street || "").trim() || (profileData.address || "").trim();
  const resolvedNotes =
    profileData.street && profileData.address ? profileData.address.trim() : "";

  const resolvedPin = String(profileData.pincode || "").replace(/\D/g, "").slice(0, 6);
  const resolvedPhone = normalizeIndianMobile(profileData.phone || "");

  savedProfileSnapshot = {
    name: (profileData.name || "").trim(),
    phone: resolvedPhone,
    pincode: resolvedPin,
    houseNumber: (profileData.houseNumber || "").trim(),
    street: resolvedStreet,
    landmark: (profileData.landmark || "").trim(),
    address: resolvedNotes,
    city: (profileData.city || "").trim(),
  };

  if (fullnameInput) fullnameInput.value = savedProfileSnapshot.name;
  if (mobileInput) mobileInput.value = savedProfileSnapshot.phone;
  if (pincodeInput) pincodeInput.value = savedProfileSnapshot.pincode;
  if (houseNumberInput) houseNumberInput.value = savedProfileSnapshot.houseNumber;
  if (streetInput) streetInput.value = savedProfileSnapshot.street;
  if (landmarkInput) landmarkInput.value = savedProfileSnapshot.landmark;
  if (additionalAddressInput) additionalAddressInput.value = savedProfileSnapshot.address;

  const summaryParts = [
    savedProfileSnapshot.name,
    savedProfileSnapshot.phone,
    [savedProfileSnapshot.houseNumber, savedProfileSnapshot.street, savedProfileSnapshot.city, savedProfileSnapshot.pincode]
      .filter(Boolean)
      .join(", "),
  ].filter(Boolean);

  if (savedProfileBanner && summaryParts.length > 0) {
    savedProfileHeading.innerHTML =
      '<i class="fa-solid fa-circle-check"></i> Auto-filled from your Saved Profile';
    savedProfileSummary.textContent = summaryParts.join("  •  ");
    savedProfileBanner.style.display = "flex";
  }

  // Keep saved values cleanly locked with visible Edit option; missing fields stay editable
  setFieldLockState(false);

  if (runPinVerify && /^[1-9][0-9]{5}$/.test(savedProfileSnapshot.pincode)) {
    verifyPincodeCode(savedProfileSnapshot.pincode, savedProfileSnapshot.city);
  }
}

EDITABLE_PROFILE_FIELDS.forEach(({ el }) => {
  if (!el) return;
  el.addEventListener("click", () => {
    if (!el.readOnly) return;
    showProfileStatus("Click 'Edit Details' above to change your saved info.");
    toggleEditDetailsBtn?.classList.remove("needs-attention");
    void toggleEditDetailsBtn?.offsetWidth;
    toggleEditDetailsBtn?.classList.add("needs-attention");
  });
});

toggleEditDetailsBtn?.addEventListener("click", () => {
  showProfileStatus("");
  const nextEditing = !isEditingDeliveryDetails;
  setFieldLockState(nextEditing);
  if (nextEditing) {
    fullnameInput?.focus();
  }
});

resetProfileDetailsBtn?.addEventListener("click", () => {
  if (!savedProfileSnapshot) return;
  showProfileStatus("");
  applyProfileToCheckoutForm(savedProfileSnapshot, { runPinVerify: true });
});

saveProfileChangesBtn?.addEventListener("click", async () => {
  const name = (fullnameInput?.value || "").trim();
  const phone = normalizeIndianMobile(mobileInput?.value || "");
  const pincode = (pincodeInput?.value || "").trim();
  const houseNumber = (houseNumberInput?.value || "").trim();
  const street = (streetInput?.value || "").trim();
  const landmark = (landmarkInput?.value || "").trim();
  const address = (additionalAddressInput?.value || "").trim();
  const city = (localitySelect?.value || savedProfileSnapshot?.city || "").trim();

  if (!name) {
    showProfileStatus("Please enter your full name before saving.");
    return;
  }
  if (phone && !/^[6-9][0-9]{9}$/.test(phone)) {
    showProfileStatus("Please enter a valid 10-digit mobile number.");
    return;
  }
  if (pincode && !/^[1-9][0-9]{5}$/.test(pincode)) {
    showProfileStatus("Please enter a valid 6-digit PIN code.");
    return;
  }

  saveProfileChangesBtn.disabled = true;
  saveProfileChangesBtn.textContent = "Saving...";
  showProfileStatus("");

  try {
    const res = await fetch("/api/auth/profile", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        name,
        phone,
        houseNumber,
        street,
        landmark,
        address,
        city,
        pincode,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.user) {
      throw new Error(data.message || "Unable to save profile changes.");
    }

    localStorage.setItem("user", JSON.stringify(data.user));
    applyProfileToCheckoutForm(data.user, { runPinVerify: false });
    showProfileStatus("✓ Saved! Your Profile has been updated for future orders.");
  } catch (err) {
    console.error("Save checkout profile error:", err);
    showProfileStatus(err.message || "Could not save profile changes.");
  } finally {
    saveProfileChangesBtn.disabled = false;
    saveProfileChangesBtn.textContent = "Save Changes to Profile";
  }
});

async function loadProfileForCheckout() {
  // Fast immediate fill from localStorage user while network request fetches full saved profile
  if (user) {
    applyProfileToCheckoutForm(user, { runPinVerify: false });
  }

  try {
    const res = await fetch("/api/auth/profile", {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.success && data.user) {
      localStorage.setItem("user", JSON.stringify(data.user));
      applyProfileToCheckoutForm(data.user, { runPinVerify: true });
    }
  } catch (err) {
    console.error("Checkout profile autofill error:", err);
  }
}

// Clear map location when locality changes
localitySelect.addEventListener("change", () => {
  if (typeof window.clearDeliveryMapSelection === "function") {
    window.clearDeliveryMapSelection();
  }

  if (verifiedPinData) {
    pincodeStatus.textContent =
      "Locality changed. Please select your delivery location on the map again.";
  }
});


function resetPincodeVerification(
  message = "PIN changed. Please verify it again."
) {
  // Invalidate any previous PIN request
  pinVerificationRequestId++;

  verifiedPinData = null;

  localitySelect.innerHTML =
    '<option value="">First verify your PIN code</option>';

  localitySelect.disabled = true;

  districtInput.value = "";
  stateInput.value = "";

  pincodeStatus.textContent = message;
  setStatusTone(pincodeStatus, message && /valid|failed|unable|not found|no valid/i.test(message) ? "error" : "");

  verifyPincodeBtn.disabled = false;
  verifyPincodeBtn.textContent = "Verify PIN";

  if (typeof window.clearDeliveryMapSelection === "function") {
    window.clearDeliveryMapSelection();
  }
}


pincodeInput.addEventListener("input", () => {
  pincodeInput.value = pincodeInput.value.replace(/\D/g, "").slice(0, 6);
  resetPincodeVerification();
});


async function verifyPincodeCode(pincode, preferredCity = "") {
  if (!/^[1-9][0-9]{5}$/.test(pincode)) {
    resetPincodeVerification("Please enter a valid 6-digit PIN code.");
    return;
  }

  const requestId = ++pinVerificationRequestId;

  verifyPincodeBtn.disabled = true;
  verifyPincodeBtn.textContent = "Verifying...";
  pincodeStatus.textContent = "Checking PIN code details...";

  try {
    const response = await fetch(
      `/api/pincode/${encodeURIComponent(pincode)}`
    );

    const result = await response.json();

    // Ignore an outdated response
    if (
      requestId !== pinVerificationRequestId ||
      pincodeInput.value.trim() !== pincode
    ) {
      return;
    }

    if (!response.ok || !result.success || !result.data) {
      throw new Error(
        result.message || "Unable to verify this PIN code."
      );
    }

    const pinData = result.data;

    if (
      pinData.pincode !== pincode ||
      !Array.isArray(pinData.localities) ||
      pinData.localities.length === 0 ||
      !pinData.district ||
      !pinData.state
    ) {
      throw new Error(
        "No valid delivery area details were found for this PIN."
      );
    }

    verifiedPinData = pinData;

    localitySelect.innerHTML =
      '<option value="">Select your locality / area</option>';

    pinData.localities.forEach((locality) => {
      const option = document.createElement("option");
      option.value = locality;
      option.textContent = locality;
      localitySelect.appendChild(option);
    });

    localitySelect.disabled = false;

    if (preferredCity) {
      const targetCity = preferredCity.trim().toLowerCase();
      const matched = pinData.localities.find(
        (loc) =>
          loc.toLowerCase() === targetCity ||
          loc.toLowerCase().includes(targetCity)
      );
      if (matched) {
        localitySelect.value = matched;
      }
    }

    districtInput.value = pinData.district;
    stateInput.value = pinData.state;

    pincodeStatus.textContent = localitySelect.value
      ? "✓ PIN verified and locality pre-selected. Please pin your delivery location on the map."
      : "✓ PIN verified. Please select your locality and pin your location on the map.";
    setStatusTone(pincodeStatus, "verified");

  } catch (error) {
    if (requestId !== pinVerificationRequestId) return;

    console.error("PIN verification error:", error);

    resetPincodeVerification(
      error.message || "PIN verification failed. Please try again."
    );

  } finally {
    if (requestId === pinVerificationRequestId) {
      verifyPincodeBtn.disabled = false;
      verifyPincodeBtn.textContent = "Verify PIN";
    }
  }
}

verifyPincodeBtn.addEventListener("click", () => {
  verifyPincodeCode(pincodeInput.value.trim());
});

loadProfileForCheckout();



// ==========================================
// GET & VALIDATE DELIVERY DETAILS
// ==========================================

function getDeliveryDetails() {
  const fullName = document.getElementById("fullname").value.trim();
  const mobile = document.getElementById("mobile").value.trim();

  const houseNumber = document.getElementById("houseNumber").value.trim();
  const street = document.getElementById("street").value.trim();
  const landmark = document.getElementById("landmark").value.trim();

  const additionalInstructions = document.getElementById("address").value.trim();

  const pincode = pincodeInput.value.trim();
  const locality = localitySelect.value;

  const latitude = document.getElementById("latitude").value;
  const longitude = document.getElementById("longitude").value;

  if (!fullName) {
    flagFieldError(fullnameInput, "Please enter your full name.");
    return null;
  }

  if (!/^[6-9][0-9]{9}$/.test(mobile)) {
    flagFieldError(mobileInput, "Please enter a valid 10-digit Indian mobile number.");
    return null;
  }

  if (!verifiedPinData || verifiedPinData.pincode !== pincode) {
    setStatusTone(pincodeStatus, "error");
    flagFieldError(pincodeInput, "Please verify your PIN code first.");
    return null;
  }

  if (!locality) {
    flagFieldError(localitySelect, "Please select your locality / area.");
    return null;
  }

  if (!houseNumber) {
    flagFieldError(houseNumberInput, "Please enter your house or flat number.");
    return null;
  }

  if (!street) {
    flagFieldError(streetInput, "Please enter your street or road.");
    return null;
  }

  if (!latitude || !longitude) {
    setStatusTone(document.getElementById("mapStatus"), "error");
    flagFieldError(document.getElementById("deliveryMap"), "Please select your delivery location on the map.");
    return null;
  }

  return {
    fullName,
    mobile,
    deliveryAddress: {
      houseNumber,
      street,
      landmark,
      additionalInstructions,
      pincode,
      city: locality,
      district: districtInput.value.trim(),
      state: stateInput.value.trim(),
      latitude: Number(latitude),
      longitude: Number(longitude)
    }
  };
}


let subtotal = 0;

// ================= SHOW CART ITEMS =================

cart.forEach((item) => {
  const itemPrice = Number(item.price);
  const itemQty = Number(item.qty);
  const itemTotal = itemPrice * itemQty;

  if (!Number.isFinite(itemTotal) || itemTotal < 0) {
    alert("Invalid cart price detected. Please review your cart.");
    window.location.replace("cart.html");
    throw new Error("Checkout stopped: invalid item total.");
  }

  subtotal += itemTotal;

  const div = document.createElement("div");
  div.className = "summary-item";

  const thumbWrap = document.createElement("div");
  thumbWrap.className = "ck-sum-thumb-wrap";
  const img = document.createElement("img");
  img.className = "ck-sum-thumb";
  img.src =
    item.image ||
    (Array.isArray(item.images) && item.images.find(Boolean)) ||
    "/images/image/no-image.png";
  img.alt = item.name || "Jewellery";
  img.onerror = function () {
    this.onerror = null;
    this.src = "/images/image/no-image.png";
  };
  const qtyBadge = document.createElement("span");
  qtyBadge.className = "ck-sum-qty";
  qtyBadge.textContent = String(itemQty);
  thumbWrap.append(img, qtyBadge);

  const meta = document.createElement("div");
  meta.className = "ck-sum-meta";
  const itemName = document.createElement("p");
  itemName.className = "ck-sum-name";
  itemName.textContent = item.name;
  meta.appendChild(itemName);
  if (item.selectedColor) {
    const shade = document.createElement("span");
    shade.className = "ck-sum-shade";
    shade.textContent = `Shade: ${item.selectedColor}`;
    meta.appendChild(shade);
  }

  const itemPriceElement = document.createElement("span");
  itemPriceElement.className = "ck-sum-price";
  itemPriceElement.textContent = formatMoneyINR(itemTotal);

  div.append(thumbWrap, meta, itemPriceElement);

  summaryContainer.appendChild(div);
});

// Final subtotal safety check
if (!Number.isFinite(subtotal) || subtotal < 0) {
  alert("Unable to calculate your cart total. Please review your cart.");
  window.location.replace("cart.html");
  throw new Error("Checkout stopped: invalid subtotal.");
}

// ================= CALCULATIONS & COUPONS =================

let discount = 0;
let discountedSubtotal = subtotal;
let gst = discountedSubtotal * 0.03;
let grandTotal = discountedSubtotal + gst;

const couponInput = document.getElementById("couponInput");
const applyCouponBtn = document.getElementById("applyCoupon");
const removeCouponBtn = document.getElementById("removeCouponBtn");
const discountRemoveBtn = document.getElementById("discountRemoveBtn");
const couponStatusEl = document.getElementById("couponStatus");
let couponRequestInProgress = false;

function syncAppliedCouponButtons(appliedCode = "") {
  const hasCoupon = Boolean(appliedCode);
  if (couponInput) {
    couponInput.readOnly = hasCoupon;
  }
  if (applyCouponBtn) {
    applyCouponBtn.style.display = hasCoupon ? "none" : "inline-block";
  }
  if (removeCouponBtn) {
    removeCouponBtn.style.display = hasCoupon ? "inline-block" : "none";
  }
  if (discountRemoveBtn) {
    discountRemoveBtn.style.display = hasCoupon ? "inline-block" : "none";
    discountRemoveBtn.textContent = hasCoupon ? `(Remove ${appliedCode})` : "Remove";
  }
}

function renderOrderSummaryTotals() {
  subtotalEl.innerText = formatMoneyINR(subtotal);
  gstEl.innerText = formatMoneyINR(gst);
  discountEl.innerText = "- " + formatMoneyINR(discount);
  grandTotalEl.innerText = formatMoneyINR(grandTotal);
}

function setCouponStatus(message, type = "") {
  if (!couponStatusEl) return;
  couponStatusEl.classList.remove("is-success", "is-error");
  couponStatusEl.textContent = message || "";
  if (message && type === "success") couponStatusEl.classList.add("is-success");
  else if (message && type === "error") couponStatusEl.classList.add("is-error");
}

function clearAppliedCoupon(message = "", isError = false) {
  discount = 0;
  discountedSubtotal = subtotal;
  gst = Math.round(discountedSubtotal * 0.03 * 100) / 100;
  grandTotal = Math.round((discountedSubtotal + gst) * 100) / 100;

  localStorage.removeItem("discount");
  localStorage.removeItem("couponCode");

  syncAppliedCouponButtons("");
  renderOrderSummaryTotals();
  setCouponStatus(message, message ? (isError ? "error" : "success") : "");
}

async function applyCouponCode(rawCode, { silent = false } = {}) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) {
    setCouponStatus("Please enter a coupon code.", "error");
    return false;
  }

  if (couponRequestInProgress) return false;

  couponRequestInProgress = true;
  if (applyCouponBtn) {
    applyCouponBtn.disabled = true;
    applyCouponBtn.textContent = "Applying...";
  }

  try {
    const res = await fetch("/api/coupon/apply", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        code,
        items: cart.map((item) => ({
          productId: item._id,
          qty: Number(item.qty),
          selectedColor: item.selectedColor || "",
        })),
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      clearAppliedCoupon(silent ? "" : (data.message || "Invalid or inapplicable coupon."), !silent);
      return false;
    }

    subtotal = Number(data.subtotal);
    discount = Number(data.discount);
    gst = Number(data.gst);
    grandTotal = Number(data.totalAmount);

    const appliedCode = data.coupon || code;
    localStorage.setItem("discount", String(discount));
    localStorage.setItem("couponCode", appliedCode);

    if (couponInput) couponInput.value = appliedCode;
    syncAppliedCouponButtons(appliedCode);

    renderOrderSummaryTotals();
    setCouponStatus(
      `✓ Coupon ${appliedCode} applied — You saved ₹${discount.toFixed(2)}!`,
      "success"
    );
    return true;
  } catch (error) {
    console.error("Coupon Error:", error);
    if (!silent) {
      setCouponStatus("Unable to apply coupon. Please try again.", "error");
    }
    return false;
  } finally {
    couponRequestInProgress = false;
    if (applyCouponBtn) {
      applyCouponBtn.disabled = false;
      applyCouponBtn.textContent = "Apply";
    }
  }
}

renderOrderSummaryTotals();

applyCouponBtn?.addEventListener("click", () => {
  applyCouponCode(couponInput?.value || "");
});

couponInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    applyCouponCode(couponInput.value);
  }
});

function handleRemoveCoupon() {
  if (couponInput) couponInput.value = "";
  clearAppliedCoupon("Coupon removed.");
}

removeCouponBtn?.addEventListener("click", handleRemoveCoupon);
discountRemoveBtn?.addEventListener("click", handleRemoveCoupon);

const savedCoupon = (localStorage.getItem("couponCode") || "").trim();
if (savedCoupon) {
  if (couponInput) couponInput.value = savedCoupon;
  applyCouponCode(savedCoupon, { silent: true });
} else {
  localStorage.removeItem("discount");
}

// ===============================
// PLACE ORDER API
// ===============================


async function placeOrder() {
  const deliveryDetails = getDeliveryDetails();

  if (!deliveryDetails) return false;

  try {
    const res = await fetch("/api/orders/place", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        items: cart.map((item) => ({
          productId: item._id,
          qty: Number(item.qty),
          selectedColor: item.selectedColor || "",
        })),

        couponCode: localStorage.getItem("couponCode") || null,

        ...deliveryDetails,
        paymentMethod,
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Order Failed");
      return false;
    }

    localStorage.removeItem("cart");
    localStorage.removeItem("discount");
    localStorage.removeItem("couponCode");

    window.location.href =
      `pages/order-success.html?id=${data.orderId}`;

    return true;

  } catch (error) {
    console.error("COD order error:", error);
    alert("Unable to place your order. Please try again.");
    return false;
  }
}



// ===============================
// OPEN RAZORPAY
// ===============================


async function openRazorpay() {
  // Validate and collect complete delivery details
  const deliveryDetails = getDeliveryDetails();

  if (!deliveryDetails) return false;

  try {
    // ============================
    // CREATE RAZORPAY ORDER
    // ============================

    const res = await fetch("/api/payment/create-order", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${userToken}`,
      },

      body: JSON.stringify({
        items: cart.map((item) => ({
          productId: item._id,
          qty: Number(item.qty),
          selectedColor: item.selectedColor || "",
        })),

        couponCode: localStorage.getItem("couponCode") || null,

        // Full address goes to backend
        ...deliveryDetails,
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Unable to start payment");
      return false;
    }

    // ============================
    // RAZORPAY CHECKOUT OPTIONS
    // ============================

    const options = {
      key: data.key,

      amount: data.order.amount,

      currency: data.order.currency,

      name: "Bella Seven",

      description: "Jewellery Purchase",

      order_id: data.order.id,

      handler: async function (response) {
        try {
          // ============================
          // VERIFY PAYMENT
          // ============================

          const verifyRes = await fetch("/api/payment/verify", {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${userToken}`,
            },

            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          const verifyData = await verifyRes.json();

          if (!verifyRes.ok || !verifyData.success) {
            alert(
              verifyData.message ||
              "Payment verification failed. Please contact Bella Seven support before trying another payment."
            );

            setPaymentStatusPending();

            return;
          }

          // ============================
          // CREATE PAID ORDER
          // Backend uses saved PaymentAttempt snapshot.
          // Do not send address or cart details again.
          // ============================

          const orderRes = await fetch(
            "/api/payment/create-paid-order",
            {
              method: "POST",

              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${userToken}`,
              },

              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            }
          );

          const orderData = await orderRes.json();

          if (!orderRes.ok || !orderData.success) {
            console.error(
              "Paid payment but order creation failed:",
              orderData
            );

            alert(
              "Your payment may have been successful, but we could not complete your order. Please do not pay again. Contact Bella Seven support with your payment ID: " +
              response.razorpay_payment_id
            );

            setPaymentStatusPending();

            return;
          }

          // ============================
          // CLEAR CART
          // ============================

          localStorage.removeItem("cart");
          localStorage.removeItem("discount");
          localStorage.removeItem("couponCode");

          // ============================
          // SUCCESS PAGE
          // ============================

          window.location.href =
            `pages/order-success.html?id=${orderData.orderId}`;

        } catch (err) {
          console.error("Payment/order processing error:", err);

          alert(
            "Your payment may have been successful, but order processing could not be completed. Please do not pay again. Contact Bella Seven support with your payment ID: " +
            response.razorpay_payment_id
          );

          setPaymentStatusPending();
        }
      },

      modal: {
        ondismiss: function () {
          resetCheckoutButton();
        }
      },

      theme: {
        color: "#D4AF37",
      },
    };

    // ============================
    // OPEN RAZORPAY
    // ============================

    const razor = new Razorpay(options);

    razor.open();

    return true;

  } catch (err) {
    console.error("Razorpay Error:", err);

    alert("Unable to start payment. Please try again.");

    return false;
  }
}


// ================= PLACE ORDER =================

const placeOrderBtn = document.querySelector(".place-order-btn");
const placeOrderLabel = placeOrderBtn?.querySelector(".ck-btn-label") || placeOrderBtn;

let checkoutInProgress = false;
const originalButtonText = placeOrderLabel ? placeOrderLabel.textContent.trim() : "Place Order";

function resetCheckoutButton() {
  checkoutInProgress = false;
  placeOrderBtn.disabled = false;
  if (placeOrderLabel) placeOrderLabel.textContent = originalButtonText;
}

function setPaymentStatusPending() {
  checkoutInProgress = true;
  placeOrderBtn.disabled = true;
  if (placeOrderLabel) placeOrderLabel.textContent = "Payment Status Pending";
}

function setCheckoutButtonBusy() {
  checkoutInProgress = true;
  placeOrderBtn.disabled = true;
  if (placeOrderLabel) placeOrderLabel.textContent = "Processing...";
}

placeOrderBtn.addEventListener("click", async () => {

  // Prevent duplicate clicks
  if (checkoutInProgress) return;

  paymentMethod = document.querySelector(
    'input[name="paymentMethod"]:checked'
  ).value;

  setCheckoutButtonBusy();

  try {

    if (paymentMethod === "COD") {

      const success = await placeOrder();

      if (!success) {
        resetCheckoutButton();
      }

      return;
    }

    if (paymentMethod === "Razorpay") {

      const opened = await openRazorpay();

      if (!opened) {
        resetCheckoutButton();
      }

      return;
    }

    resetCheckoutButton();

  } catch (error) {

    console.error("Checkout error:", error);
    resetCheckoutButton();

  }

});

// _______________________________________________________________________________



/* ==========================================
   BELLA SEVEN — DELIVERY LOCATION MAP
   Leaflet + OpenStreetMap
========================================== */

const deliveryMapElement = document.getElementById("deliveryMap");

if (deliveryMapElement && typeof L !== "undefined") {

  // Default map center: India
  const deliveryMap = L.map("deliveryMap").setView(
    [22.9734, 78.6569],
    5
  );

  // OpenStreetMap tiles
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  }).addTo(deliveryMap);

  let deliveryMarker = null;
  let geolocationRequestId = 0;

  const latitudeInput = document.getElementById("latitude");
  const longitudeInput = document.getElementById("longitude");
  const mapStatus = document.getElementById("mapStatus");
  const locateMeBtn = document.getElementById("locateMeBtn");

  // Clear previously selected location
  window.clearDeliveryMapSelection = function () {

    geolocationRequestId++;

    if (locateMeBtn) {
      locateMeBtn.disabled = false;
    }

    if (deliveryMarker) {
      deliveryMap.removeLayer(deliveryMarker);
      deliveryMarker = null;
    }

    latitudeInput.value = "";
    longitudeInput.value = "";

    mapStatus.textContent =
      "Please select your delivery location on the map.";
    setStatusTone(mapStatus, "");
  };

  // Save selected coordinates and create/update marker
  function updateDeliveryLocation(lat, lng) {

    latitudeInput.value = Number(lat).toFixed(7);
    longitudeInput.value = Number(lng).toFixed(7);

    if (!deliveryMarker) {

      deliveryMarker = L.marker([lat, lng], {
        draggable: true
      }).addTo(deliveryMap);

      // Attach drag event only once
      deliveryMarker.on("dragend", function (event) {

        const position = event.target.getLatLng();

        latitudeInput.value = position.lat.toFixed(7);
        longitudeInput.value = position.lng.toFixed(7);

        mapStatus.textContent =
          "✓ Delivery location updated successfully.";
        setStatusTone(mapStatus, "verified");
      });

    } else {

      deliveryMarker.setLatLng([lat, lng]);

    }

    deliveryMarker.bindPopup("Your selected delivery location");

    mapStatus.textContent =
      "✓ Location pinned successfully. Drag the marker to fine-tune if needed.";
    setStatusTone(mapStatus, "verified");
  }

  // Customer selects location by clicking the map
  deliveryMap.on("click", function (event) {

    if (!verifiedPinData) {
      mapStatus.textContent =
        "Please verify your PIN code before selecting your delivery location.";
      setStatusTone(mapStatus, "error");
      return;
    }

    // Invalidate any pending GPS request
    geolocationRequestId++;

    if (locateMeBtn) {
      locateMeBtn.disabled = false;
    }

    updateDeliveryLocation(
      event.latlng.lat,
      event.latlng.lng
    );

  });

  // Use current location
  if (locateMeBtn) {

    locateMeBtn.addEventListener("click", function () {

      if (!verifiedPinData) {
        mapStatus.textContent =
          "Please verify your PIN code first.";
        setStatusTone(mapStatus, "error");
        return;
      }

      if (!navigator.geolocation) {

        mapStatus.textContent =
          "Your browser does not support location services.";

        return;
      }

      mapStatus.textContent =
        "Getting your current location...";

      locateMeBtn.disabled = true;

      const requestId = ++geolocationRequestId;

      navigator.geolocation.getCurrentPosition(

        function (position) {

          if (requestId !== geolocationRequestId) return;

          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          deliveryMap.setView([lat, lng], 17);

          updateDeliveryLocation(lat, lng);

          if (deliveryMarker) {
            deliveryMarker.openPopup();
          }

          locateMeBtn.disabled = false;

        },

        function (error) {

          if (requestId !== geolocationRequestId) return;

          console.error("Location Error:", error);

          const messages = {
            1: "Location permission denied. Please allow location access.",
            2: "Your current location is unavailable.",
            3: "Location request timed out. Please try again."
          };

          mapStatus.textContent =
            messages[error.code] ||
            "Unable to detect your location.";

          locateMeBtn.disabled = false;

        },

        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        }

      );

    });

  }

  // Ensure map renders correctly
  setTimeout(function () {
    deliveryMap.invalidateSize();
  }, 300);

}
