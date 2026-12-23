// ==========================================
// BELLA SEVEN
// OFFERS & COUPONS ADMIN
// ==========================================


// ==========================================
// GLOBAL VARIABLES
// ==========================================

let coupons = [];
let editingCouponId = null;


// ==========================================
// DOM ELEMENTS
// ==========================================

const couponModal = document.getElementById("couponModal");
const couponForm = document.getElementById("couponForm");

const couponModalTitle =
  document.getElementById("couponModalTitle");

const couponCode =
  document.getElementById("couponCode");

const couponType =
  document.getElementById("couponType");

const couponValue =
  document.getElementById("couponValue");

const couponMinOrder =
  document.getElementById("couponMinOrder");

const couponExpiry =
  document.getElementById("couponExpiry");

const couponActive =
  document.getElementById("couponActive");

const couponsContainer =
  document.getElementById("couponsContainer");

const couponsEmptyState =
  document.getElementById("couponsEmptyState");


// ==========================================
// LOAD ALL COUPONS
// ==========================================

function handleAdminAuthFailure(res) {
  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem("adminLoggedIn");
    localStorage.removeItem("adminToken");
    alert("Admin session expired. Please login again.");
    window.location.href = "/admin-pages/admin-login.html";
    return true;
  }
  return false;
}

async function loadCoupons() {
  try {
    couponsContainer.innerHTML = `
      <div class="coupons-loading">
        Loading coupons...
      </div>
    `;

    const res = await fetch("/api/coupon/admin/all", {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
      },
    });

    if (handleAdminAuthFailure(res)) return;

    if (!res.ok) {
      throw new Error("Coupons API failed");
    }

    const data = await res.json();

    if (!data.success) {
      throw new Error(
        data.message || "Unable to load coupons"
      );
    }

    coupons = Array.isArray(data.coupons)
      ? data.coupons
      : [];

    updateCouponStats();
    renderCoupons();

  } catch (err) {
    console.error("🔥 COUPONS LOAD ERROR:", err);

    couponsContainer.innerHTML = `
      <div class="coupons-error">
        <h3>Unable to load coupons</h3>
        <p>Please refresh the page and try again.</p>
      </div>
    `;

    updateCouponStats();
  }
}


// ==========================================
// UPDATE SUMMARY STATS
// ==========================================

function updateCouponStats() {

  const totalCoupons =
    document.getElementById("totalCoupons");

  const activeCoupons =
    document.getElementById("activeCoupons");

  const inactiveCoupons =
    document.getElementById("inactiveCoupons");

  const expiredCoupons =
    document.getElementById("expiredCoupons");


  const active = coupons.filter(
    (coupon) => coupon.active === true && !isCouponExpired(coupon)
  );

  const inactive = coupons.filter(
    (coupon) => coupon.active !== true
  );

  const expired = coupons.filter(
    (coupon) => isCouponExpired(coupon)
  );


  if (totalCoupons) {
    totalCoupons.textContent = coupons.length;
  }

  if (activeCoupons) {
    activeCoupons.textContent = active.length;
  }

  if (inactiveCoupons) {
    inactiveCoupons.textContent = inactive.length;
  }

  if (expiredCoupons) {
    expiredCoupons.textContent = expired.length;
  }
}


// ==========================================
// CHECK EXPIRY
// ==========================================

function isCouponExpired(coupon) {

  if (!coupon.expiry) {
    return false;
  }

  return new Date(coupon.expiry) < new Date();
}


// ==========================================
// FORMAT DATE
// ==========================================

function formatCouponDate(date) {

  if (!date) {
    return "No expiry";
  }

  const parsedDate = new Date(date);

  if (isNaN(parsedDate.getTime())) {
    return "No expiry";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}


// ==========================================
// FORMAT DISCOUNT
// ==========================================

function formatDiscount(coupon) {

  const value = Number(coupon.value || 0);

  if (coupon.type === "percent") {
    return `${value}% OFF`;
  }

  return `₹${value} OFF`;
}


// ==========================================
// RENDER COUPONS
// ==========================================

function renderCoupons() {

  if (!couponsContainer) {
    return;
  }


  // EMPTY STATE

  if (coupons.length === 0) {

    couponsContainer.innerHTML = "";

    if (couponsEmptyState) {
      couponsEmptyState.style.display = "flex";
    }

    return;
  }


  if (couponsEmptyState) {
    couponsEmptyState.style.display = "none";
  }


  couponsContainer.innerHTML = "";


  coupons.forEach((coupon) => {

    const card = document.createElement("div");

    card.className = "coupon-card";


    const expired = isCouponExpired(coupon);


    let statusClass = "active";
    let statusText = "ACTIVE";


    if (expired) {

      statusClass = "expired";
      statusText = "EXPIRED";

    } else if (!coupon.active) {

      statusClass = "inactive";
      statusText = "INACTIVE";
    }


    card.innerHTML = `

      <div class="coupon-card-top">

        <div class="coupon-code-box">

          <span class="coupon-code-label">
            COUPON CODE
          </span>

          <strong class="coupon-code">
            ${escapeHtml(coupon.code)}
          </strong>

        </div>

        <span class="coupon-status ${statusClass}">
          ${statusText}
        </span>

      </div>


      <div class="coupon-discount">

        <span class="discount-label">
          DISCOUNT
        </span>

        <strong>
          ${formatDiscount(coupon)}
        </strong>

      </div>


      <div class="coupon-details">

        <div class="coupon-detail">

          <span>
            Minimum Order
          </span>

          <strong>
            ₹${Number(coupon.minOrder || 0).toLocaleString("en-IN")}
          </strong>

        </div>


        <div class="coupon-detail">

          <span>
            Expiry
          </span>

          <strong>
            ${formatCouponDate(coupon.expiry)}
          </strong>

        </div>

      </div>

         <!-- ========================================== 
           HOMEPAGE OFFER CONTROL 
         ==========================================  -->

      <div class="homepage-offer-control">

        <div class="homepage-offer-info">

          <span class="homepage-offer-label">
            HOMEPAGE OFFER
          </span>

          <strong>
            Show this offer on homepage
          </strong>

          <small>
            Display this coupon in the top announcement bar.
          </small>

        </div>

        <label class="homepage-offer-switch">

          <input
            type="checkbox"
            class="homepage-offer-checkbox"
            data-id="${coupon._id}"
            ${coupon.showOnHomepage ? "checked" : ""}
          />

          <span class="homepage-offer-slider"></span>

        </label>

      </div>


      <div class="coupon-actions">

        <button
          type="button"
          class="coupon-action-btn edit"
          data-action="edit"
          data-id="${coupon._id}"
        >
          Edit
        </button>


        <button
          type="button"
          class="coupon-action-btn toggle"
          data-action="toggle"
          data-id="${coupon._id}"
        >
          ${coupon.active ? "Deactivate" : "Activate"}
        </button>


        <button
          type="button"
          class="coupon-action-btn delete"
          data-action="delete"
          data-id="${coupon._id}"
        >
          Delete
        </button>

      </div>

    `;


    couponsContainer.appendChild(card);
  });
}


// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHtml(value) {

  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}


// ==========================================
// OPEN CREATE MODAL
// ==========================================

function openCreateCouponModal() {

  editingCouponId = null;

  couponModalTitle.textContent = "Create Coupon";

  couponForm.reset();

  couponActive.checked = true;

  couponCode.value = "";

  couponType.value = "percent";

  couponValue.value = "";

  couponMinOrder.value = "";

  couponExpiry.value = "";

  couponModal.style.display = "flex";

  document.body.classList.add("modal-open");

  setTimeout(() => {
    couponCode.focus();
  }, 100);
}


// ==========================================
// OPEN EDIT MODAL
// ==========================================

function openEditCouponModal(coupon) {

  editingCouponId = coupon._id;

  couponModalTitle.textContent = "Edit Coupon";


  couponCode.value = coupon.code || "";

  couponType.value = coupon.type || "percent";

  couponValue.value = coupon.value ?? "";

  couponMinOrder.value = coupon.minOrder ?? "";

  couponActive.checked = coupon.active !== false;


  if (coupon.expiry) {

    const expiryDate = new Date(coupon.expiry);

    if (!isNaN(expiryDate.getTime())) {

      const year = expiryDate.getFullYear();

      const month = String(
        expiryDate.getMonth() + 1
      ).padStart(2, "0");

      const day = String(
        expiryDate.getDate()
      ).padStart(2, "0");

      couponExpiry.value =
        `${year}-${month}-${day}`;

    } else {

      couponExpiry.value = "";
    }

  } else {

    couponExpiry.value = "";
  }


  couponModal.style.display = "flex";

  document.body.classList.add("modal-open");

  setTimeout(() => {
    couponCode.focus();
  }, 100);
}


// ==========================================
// CLOSE MODAL
// ==========================================

function closeCouponModal() {

  editingCouponId = null;

  couponModal.style.display = "none";

  document.body.classList.remove("modal-open");

  couponForm.reset();

  couponActive.checked = true;
}


// ==========================================
// CREATE COUPON
// ==========================================

async function createCoupon(formData) {
  const res = await fetch("/api/coupon/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
    },
    body: JSON.stringify(formData),
  });

  if (handleAdminAuthFailure(res)) {
    throw new Error("Admin session expired");
  }

  const data = await res.json();

  if (!res.ok || data.success === false) {
    throw new Error(
      data.message || "Unable to create coupon"
    );
  }

  return data;
}


// ==========================================
// UPDATE COUPON
// ==========================================

async function updateCoupon(id, formData) {
  const res = await fetch(
    `/api/coupon/admin/${id}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
      },
      body: JSON.stringify(formData),
    }
  );

  if (handleAdminAuthFailure(res)) {
    throw new Error("Admin session expired");
  }

  const data = await res.json();

  if (!res.ok || data.success === false) {
    throw new Error(
      data.message || "Unable to update coupon"
    );
  }

  return data;
}


// ==========================================
// SAVE COUPON
// ==========================================

async function saveCoupon(event) {

  event.preventDefault();


  const code =
    couponCode.value.trim().toUpperCase();

  const type =
    couponType.value;

  const value =
    Number(couponValue.value);

  const minOrder =
    Number(couponMinOrder.value) || 0;

  const expiry =
    couponExpiry.value || null;

  const active =
    couponActive.checked;


  // BASIC VALIDATION

  if (!code) {

    alert("Please enter a coupon code.");
    couponCode.focus();
    return;
  }


  if (!value || value <= 0) {

    alert("Please enter a valid discount value.");
    couponValue.focus();
    return;
  }


  if (type === "percent" && value > 100) {

    alert(
      "Percentage discount cannot exceed 100%."
    );

    couponValue.focus();

    return;
  }


  if (minOrder < 0) {

    alert("Minimum order cannot be negative.");

    couponMinOrder.focus();

    return;
  }


  // PREVENT EXPIRED DATE

  if (expiry) {

    const selectedDate =
      new Date(`${expiry}T23:59:59`);

    if (selectedDate < new Date()) {

      const confirmExpired = confirm(
        "This expiry date is already in the past. Continue?"
      );

      if (!confirmExpired) {
        return;
      }
    }
  }


  const formData = {
    code,
    type,
    value,
    minOrder,
    expiry,
    active,
  };


  const saveButton =
    document.getElementById("saveCouponBtn");


  try {

    saveButton.disabled = true;

    saveButton.textContent =
      editingCouponId
        ? "Updating..."
        : "Saving...";


    if (editingCouponId) {

      await updateCoupon(
        editingCouponId,
        formData
      );

      alert("Coupon updated successfully ✨");

    } else {

      await createCoupon(formData);

      alert("Coupon created successfully ✨");
    }


    closeCouponModal();

    await loadCoupons();

  } catch (err) {

    console.error(
      "🔥 SAVE COUPON ERROR:",
      err
    );

    alert(
      err.message ||
      "Unable to save coupon."
    );

  } finally {

    saveButton.disabled = false;

    saveButton.textContent =
      "Save Coupon";
  }
}


// ==========================================
// TOGGLE COUPON
// ==========================================

async function toggleCoupon(id) {

  const coupon =
    coupons.find(
      (item) => item._id === id
    );


  if (!coupon) {
    return;
  }


  const action =
    coupon.active
      ? "deactivate"
      : "activate";


  const confirmed = confirm(
    `Are you sure you want to ${action} "${coupon.code}"?`
  );


  if (!confirmed) {
    return;
  }


  try {

    const res = await fetch(
      `/api/coupon/admin/${id}/toggle`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
        },
      }
    );


    const data = await res.json();


    if (!res.ok || !data.success) {

      throw new Error(
        data.message ||
        "Unable to change coupon status"
      );
    }


    await loadCoupons();

  } catch (err) {

    console.error(
      "🔥 TOGGLE COUPON ERROR:",
      err
    );

    alert(
      err.message ||
      "Unable to change coupon status."
    );
  }
}


// ==========================================
// DELETE COUPON
// ==========================================

async function deleteCoupon(id) {

  const coupon =
    coupons.find(
      (item) => item._id === id
    );


  if (!coupon) {
    return;
  }


  const confirmed = confirm(
    `Delete coupon "${coupon.code}"?\n\nThis action cannot be undone.`
  );


  if (!confirmed) {
    return;
  }


  try {

    const res = await fetch(
      `/api/coupon/admin/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
        },
      }
    );


    const data = await res.json();


    if (!res.ok || !data.success) {

      throw new Error(
        data.message ||
        "Unable to delete coupon"
      );
    }


    alert("Coupon deleted successfully.");

    await loadCoupons();

  } catch (err) {

    console.error(
      "🔥 DELETE COUPON ERROR:",
      err
    );

    alert(
      err.message ||
      "Unable to delete coupon."
    );
  }
}


// ==========================================
// COUPON CARD ACTIONS
// ==========================================

if (couponsContainer) {

  couponsContainer.addEventListener(
    "click",
    (event) => {

      const button =
        event.target.closest(
          ".coupon-action-btn"
        );


      if (!button) {
        return;
      }


      const action =
        button.dataset.action;

      const id =
        button.dataset.id;


      if (action === "edit") {

        const coupon =
          coupons.find(
            (item) => item._id === id
          );

        if (coupon) {
          openEditCouponModal(coupon);
        }

      }


      if (action === "toggle") {

        toggleCoupon(id);

      }


      if (action === "delete") {

        deleteCoupon(id);

      }

    }
  );
}


// ==========================================
// CREATE BUTTON
// ==========================================

const createCouponBtn =
  document.getElementById("createCouponBtn");

if (createCouponBtn) {

  createCouponBtn.addEventListener(
    "click",
    openCreateCouponModal
  );
}


// ==========================================
// EMPTY STATE CREATE BUTTON
// ==========================================

const emptyCreateCouponBtn =
  document.getElementById(
    "emptyCreateCouponBtn"
  );

if (emptyCreateCouponBtn) {

  emptyCreateCouponBtn.addEventListener(
    "click",
    openCreateCouponModal
  );
}


// ==========================================
// CLOSE BUTTON
// ==========================================

const closeCouponModalBtn =
  document.getElementById(
    "closeCouponModal"
  );

if (closeCouponModalBtn) {

  closeCouponModalBtn.addEventListener(
    "click",
    closeCouponModal
  );
}


// ==========================================
// CANCEL BUTTON
// ==========================================

const cancelCouponBtn =
  document.getElementById(
    "cancelCouponBtn"
  );

if (cancelCouponBtn) {

  cancelCouponBtn.addEventListener(
    "click",
    closeCouponModal
  );
}


// ==========================================
// MODAL OVERLAY CLOSE
// ==========================================

const couponModalOverlay =
  document.querySelector(
    ".coupon-modal-overlay"
  );

if (couponModalOverlay) {

  couponModalOverlay.addEventListener(
    "click",
    closeCouponModal
  );
}


// ==========================================
// ESC KEY CLOSE
// ==========================================

document.addEventListener(
  "keydown",
  (event) => {

    if (
      event.key === "Escape" &&
      couponModal &&
      couponModal.style.display === "flex"
    ) {
      closeCouponModal();
    }

  }
);


// ==========================================
// FORM SUBMIT
// ==========================================

if (couponForm) {

  couponForm.addEventListener(
    "submit",
    saveCoupon
  );
}


// ==========================================
// REFRESH COUPONS
// ==========================================

const refreshCoupons =
  document.getElementById(
    "refreshCoupons"
  );

if (refreshCoupons) {

  refreshCoupons.addEventListener(
    "click",
    async () => {

      refreshCoupons.disabled = true;

      refreshCoupons.textContent =
        "↻ Loading...";


      await loadCoupons();


      refreshCoupons.disabled = false;

      refreshCoupons.textContent =
        "↻ Refresh";
    }
  );
}


// ==========================================
// INITIAL LOAD
// ==========================================


// ==========================================
// HOMEPAGE OFFER TOGGLE
// ==========================================

if (couponsContainer) {

  couponsContainer.addEventListener(
    "change",
    async (event) => {

      const checkbox =
        event.target.closest(
          ".homepage-offer-checkbox"
        );

      if (!checkbox) {
        return;
      }

      const id = checkbox.dataset.id;

      const shouldShow =
        checkbox.checked;


      try {

        checkbox.disabled = true;


        let res;

        if (shouldShow) {
          res = await fetch(
            `/api/coupon/admin/${id}/homepage`,
            {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
              },
            }
          );
        } else {
          res = await fetch(
            `/api/coupon/admin/${id}/homepage/remove`,
            {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
              },
            }
          );
        }


        const data = await res.json();


        if (!res.ok || !data.success) {
          throw new Error(
            data.message ||
            "Unable to update homepage offer"
          );
        }


        await loadCoupons();

      } catch (err) {

        console.error(
          "🔥 HOMEPAGE OFFER UPDATE ERROR:",
          err
        );

        checkbox.checked = !shouldShow;

        alert(
          err.message ||
          "Unable to update homepage offer."
        );

      } finally {

        checkbox.disabled = false;
      }
    }
  );
}

loadCoupons();