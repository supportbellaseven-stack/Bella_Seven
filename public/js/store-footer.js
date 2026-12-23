/* ============================================= */
/* BELLA SEVEN - SHARED STOREFRONT FOOTER LOADER */
/* ============================================= */
(function () {
  if (window.__bellaFooterLoaded) return;
  if (window.location.pathname.includes("/admin")) return;
  window.__bellaFooterLoaded = true;

  function ensureStyles() {
    if (!document.querySelector('link[href*="/css/footer.css"]')) {
      const footerCss = document.createElement("link");
      footerCss.rel = "stylesheet";
      footerCss.href = "/css/footer.css?v=20261207a";
      document.head.appendChild(footerCss);
    }

    if (!document.querySelector('link[href*="font-awesome"]')) {
      const fa = document.createElement("link");
      fa.rel = "stylesheet";
      fa.href =
        "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css";
      document.head.appendChild(fa);
    }
  }

  if (typeof window.subscribeNewsletter !== "function") {
    window.subscribeNewsletter = async function () {
      const emailInput = document.getElementById("newsletterEmail");
      const email = (emailInput?.value || "").trim();
      if (!email || !email.includes("@")) {
        alert("Please enter a valid email address");
        return;
      }

      try {
        const res = await fetch("/api/newsletter/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        alert(data.message || "Subscribed!");
        if (data.success && emailInput) emailInput.value = "";
      } catch (err) {
        console.error("Newsletter subscribe error:", err);
        alert("Something went wrong. Please try again.");
      }
    };
  }

  function injectFooter() {
    if (document.querySelector("footer.footer")) return;
    ensureStyles();

    const footer = document.createElement("footer");
    footer.className = "footer";
    footer.innerHTML = `
      <div class="footer-top">
        <div class="footer-brand">
          <h2>Bella Seven</h2>
          <p>
            Timeless luxury jewellery crafted for elegance, grace, and modern
            royalty.
          </p>
          <div class="footer-socials">
            <a href="https://instagram.com/bella_seven__" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <i class="fab fa-instagram"></i>
            </a>
            <a href="https://pinterest.com/" target="_blank" rel="noopener noreferrer" aria-label="Pinterest">
              <i class="fab fa-pinterest-p"></i>
            </a>
            <a
              href="https://wa.me/919571779375?text=Hi%20Bella%20Seven%20I%20want%20to%20know%20about%20your%20jewellery%20collection"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
            >
              <i class="fab fa-whatsapp"></i>
            </a>
            <a href="https://facebook.com/Bella%20Seven" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <i class="fa-brands fa-facebook-f"></i>
            </a>
          </div>
        </div>

        <div class="footer-links">
          <div class="footer-column">
            <h3>Support</h3>
            <a href="/contact.html">Contact Us</a>
            <a href="/pages/shipping.html">Shipping</a>
            <a href="/pages/returns.html">Returns</a>
            <a href="/pages/faq.html">FAQs</a>
          </div>

          <div class="footer-column">
            <h3>Company</h3>
            <a href="/blogs.html">Blogs</a>
            <a href="/pages/about.html">About</a>
            <a href="/pages/privacy-policy.html">Privacy Policy</a>
            <a href="/pages/terms.html">Terms &amp; Conditions</a>
          </div>
        </div>
      </div>

      <div class="footer-newsletter">
        <h3>Join The Bella Seven World</h3>
        <p>
          Get exclusive launches, premium collections &amp; luxury offers
          directly to your inbox.
        </p>
        <div class="newsletter-box">
          <input
            type="email"
            placeholder="Enter your email"
            id="newsletterEmail"
            autocomplete="email"
          />
          <button type="button" onclick="subscribeNewsletter()">
            Unlock Exclusive Access
          </button>
        </div>
      </div>

      <div class="footer-trust">
        <span>✔ Secure Checkout</span>
        <span>✔ Premium Craftsmanship</span>
        <span>✔ Trusted Jewellery Brand</span>
      </div>

      <div class="footer-bottom">
        <p>© 2026 Bella Seven Jewellery | All Rights Reserved</p>
      </div>
    `;

    document.body.style.paddingBottom = "0px";
    document.body.appendChild(footer);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectFooter);
  } else {
    injectFooter();
  }
})();
