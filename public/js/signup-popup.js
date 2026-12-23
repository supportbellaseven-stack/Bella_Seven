/* ============================================= */
/* BELLA SEVEN - 10s TIMED SIGNUP POPUP          */
/* ============================================= */
(function () {
  if (window.__bellaSignupPopupInitialized) return;

  const path = window.location.pathname.toLowerCase();
  const excludedPaths = [
    "/admin",
    "/pages/login.html",
    "/pages/signup.html",
    "/pages/forgot-password.html",
    "/pages/reset-password.html",
    "/pages/verify-otp.html",
    "/pages/signup-verify-otp.html",
  ];
  if (excludedPaths.some((p) => path.includes(p))) return;

  window.__bellaSignupPopupInitialized = true;

  const DELAY_MS = 25000;
  const DISMISS_KEY = "bellaSignupPopupDismissed";
  const VISIT_START_KEY = "bellaSignupVisitStart";
  const CSS_HREF = "/css/signup-popup.css?v=20261212a";

  function isLoggedIn() {
    try {
      const token = localStorage.getItem("userToken");
      const user = JSON.parse(localStorage.getItem("user") || "null");
      return Boolean(token && user && user._id);
    } catch {
      return false;
    }
  }

  function isDismissed() {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  }

  function markDismissed() {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore sessionStorage restrictions
    }
  }

  if (isLoggedIn() || isDismissed()) return;

  function ensureStylesheet() {
    if (!document.querySelector('link[href*="/css/signup-popup.css"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = CSS_HREF;
      document.head.appendChild(link);
    }
  }

  function showToastMessage(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3200);
  }

  function refreshAuthUI(user) {
    const profileBtn = document.getElementById("headerProfileBtn");
    if (profileBtn) {
      profileBtn.href = "/pages/profile.html";
      profileBtn.title = `My Profile (${user.name || user.email || "Account"})`;
      profileBtn.classList.add("is-logged-in");
    }

    const authArea = document.getElementById("authArea");
    if (authArea) {
      authArea.replaceChildren();
      const wrap = document.createElement("div");
      wrap.className = "user-profile";

      const avatar = document.createElement("div");
      avatar.className = "user-avatar";
      avatar.innerHTML = '<i class="fa-solid fa-user"></i>';

      const details = document.createElement("div");
      details.className = "user-details";
      const h3 = document.createElement("h3");
      h3.textContent = user.name || "Bella User";
      const p = document.createElement("p");
      p.textContent = user.email || user.phone || "";

      details.append(h3, p);
      wrap.append(avatar, details);
      authArea.appendChild(wrap);
    }

    const authActionArea = document.getElementById("authActionArea");
    if (authActionArea) {
      authActionArea.innerHTML =
        '<a href="#" onclick="logout(); return false;"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>';
    }
  }

  async function hydrateOfferHeadline(offerEl) {
    if (!offerEl) return;
    try {
      const res = await fetch("/api/coupon/homepage-offer", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data.success || !data.offer) return;
      const offer = data.offer;
      if (offer.type === "percent") {
        offerEl.textContent = `Enjoy ${Number(offer.value)}% Off with code ${offer.code}`;
      } else {
        offerEl.textContent = `Enjoy ₹${Number(offer.value).toLocaleString("en-IN")} Off with code ${offer.code}`;
      }
    } catch {
      // Keep default offer headline
    }
  }

  function openSignupPopup() {
    if (isLoggedIn() || isDismissed()) return;
    if (document.getElementById("bellaSignupOverlay")) return;

    ensureStylesheet();

    const overlay = document.createElement("div");
    overlay.id = "bellaSignupOverlay";
    overlay.className = "bella-signup-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "bellaSignupHeading");

    overlay.innerHTML = `
      <div class="bella-signup-modal">
        <button
          type="button"
          class="bella-signup-close"
          id="bellaSignupCloseBtn"
          aria-label="Close signup popup"
        >&times;</button>

        <h2 class="bella-signup-title" id="bellaSignupHeading">Unlock the World of Bella Seven</h2>

        <div class="bella-signup-image-wrap">
          <img src="/images/image/earring.jpg" alt="Bella Seven Signature Jewellery" />
        </div>

        <p class="bella-signup-offer" id="bellaSignupOfferText">
          Enjoy Exclusive Member Privileges
        </p>
        <div class="bella-signup-plus">+</div>
        <p class="bella-signup-sub">
          Be the first to know about new arrivals, sales, exclusive offers, and special events.
        </p>

        <form class="bella-signup-form" id="bellaSignupPopupForm" novalidate>
          <input
            type="text"
            class="bella-signup-input"
            id="bellaPopupName"
            placeholder="Enter Your Name"
            autocomplete="name"
            required
          />

          <input
            type="email"
            class="bella-signup-input"
            id="bellaPopupEmail"
            placeholder="Enter Your Email"
            autocomplete="email"
            required
          />

          <div class="bella-signup-phone-group">
            <span class="bella-signup-country-code">
              +91 <span class="bella-signup-country-tag">IN</span>
            </span>
            <input
              type="tel"
              id="bellaPopupPhone"
              inputmode="numeric"
              maxlength="10"
              placeholder="Enter Your Mobile Number"
              autocomplete="tel-national"
              required
            />
          </div>

          <div class="bella-signup-password-wrap">
            <input
              type="password"
              class="bella-signup-input"
              id="bellaPopupPassword"
              placeholder="Create Password (min 6 characters)"
              minlength="6"
              autocomplete="new-password"
              required
            />
            <button
              type="button"
              class="bella-signup-eye-btn"
              id="bellaPopupTogglePass"
              aria-label="Show password"
              title="Show password"
            >
              <i class="fa-regular fa-eye"></i>
            </button>
          </div>

          <div class="bella-signup-error" id="bellaPopupError" role="alert"></div>

          <button type="submit" class="bella-signup-submit" id="bellaPopupSubmitBtn">
            SUBMIT
          </button>
        </form>

        <div class="bella-signup-success-box" id="bellaPopupSuccessBox">
          <div class="bella-signup-success-icon">
            <i class="fa-solid fa-check"></i>
          </div>
          <h3>Welcome to Bella Seven</h3>
          <p id="bellaPopupSuccessMsg">Your account has been created and you are now logged in.</p>
        </div>

        <p class="bella-signup-footer-link" id="bellaPopupFooterLink">
          Already have an account? <a href="/pages/login.html">Login</a>
        </p>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => {
      overlay.classList.add("is-open");
    });

    const closeBtn = document.getElementById("bellaSignupCloseBtn");
    const form = document.getElementById("bellaSignupPopupForm");
    const nameInput = document.getElementById("bellaPopupName");
    const emailInput = document.getElementById("bellaPopupEmail");
    const phoneInput = document.getElementById("bellaPopupPhone");
    const passwordInput = document.getElementById("bellaPopupPassword");
    const togglePassBtn = document.getElementById("bellaPopupTogglePass");
    const errorEl = document.getElementById("bellaPopupError");
    const submitBtn = document.getElementById("bellaPopupSubmitBtn");
    const successBox = document.getElementById("bellaPopupSuccessBox");
    const footerLink = document.getElementById("bellaPopupFooterLink");
    const offerTextEl = document.getElementById("bellaSignupOfferText");

    hydrateOfferHeadline(offerTextEl);

    function setError(message) {
      if (!message) {
        errorEl.textContent = "";
        errorEl.classList.remove("is-visible");
        return;
      }
      errorEl.textContent = message;
      errorEl.classList.add("is-visible");
    }

    function closePopup(rememberDismiss = true) {
      if (rememberDismiss) markDismissed();
      overlay.classList.remove("is-open");
      document.removeEventListener("keydown", handleEsc);
      setTimeout(() => overlay.remove(), 280);
    }

    function handleEsc(e) {
      if (e.key === "Escape") {
        closePopup(true);
      }
    }

    closeBtn.addEventListener("click", () => closePopup(true));
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closePopup(true);
    });
    document.addEventListener("keydown", handleEsc);

    phoneInput.addEventListener("input", () => {
      phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
    });

    togglePassBtn.addEventListener("click", () => {
      const showing = passwordInput.type === "text";
      passwordInput.type = showing ? "password" : "text";
      togglePassBtn.innerHTML = showing
        ? '<i class="fa-regular fa-eye"></i>'
        : '<i class="fa-regular fa-eye-slash"></i>';
      togglePassBtn.setAttribute(
        "aria-label",
        showing ? "Show password" : "Hide password"
      );
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setError("");

      const name = nameInput.value.trim();
      const email = emailInput.value.trim().toLowerCase();
      const phone = phoneInput.value.replace(/\D/g, "");
      const password = passwordInput.value;

      if (!name) {
        setError("Please enter your full name.");
        nameInput.focus();
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Please enter a valid email address.");
        emailInput.focus();
        return;
      }

      if (!/^\d{10}$/.test(phone)) {
        setError("Please enter a valid 10-digit mobile number.");
        phoneInput.focus();
        return;
      }

      if (!password || password.length < 6) {
        setError("Password must be at least 6 characters long.");
        passwordInput.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "CREATING ACCOUNT...";

      try {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, phone, email, password }),
        });

        const d = await res.json();

        if (!d.success) {
          setError(d.message || "Signup failed. Please try again.");
          submitBtn.disabled = false;
          submitBtn.textContent = "SUBMIT";
          return;
        }

        if (d.token && d.user) {
          const userData = {
            _id: d.user._id,
            name: d.user.name,
            phone: d.user.phone || "",
            email: d.user.email || "",
          };
          localStorage.setItem("userToken", d.token);
          localStorage.setItem("user", JSON.stringify(userData));
          refreshAuthUI(userData);
          window.dispatchEvent(new CustomEvent("bella:auth-changed", { detail: userData }));
        }

        markDismissed();
        form.style.display = "none";
        if (footerLink) footerLink.style.display = "none";
        successBox.classList.add("is-visible");
        showToastMessage("Account created! Welcome to Bella Seven.");

        setTimeout(() => {
          closePopup(true);
        }, 1600);
      } catch (err) {
        console.error("POPUP SIGNUP ERROR:", err);
        setError("Something went wrong. Please try again.");
        submitBtn.disabled = false;
        submitBtn.textContent = "SUBMIT";
      }
    });
  }

  function schedulePopup() {
    let remaining = DELAY_MS;
    try {
      const now = Date.now();
      const savedStart = Number(sessionStorage.getItem(VISIT_START_KEY));
      if (Number.isFinite(savedStart) && savedStart > 0) {
        remaining = Math.max(0, DELAY_MS - (now - savedStart));
      } else {
        sessionStorage.setItem(VISIT_START_KEY, String(now));
      }
    } catch {
      remaining = DELAY_MS;
    }

    setTimeout(openSignupPopup, remaining);
  }

  schedulePopup();
})();

