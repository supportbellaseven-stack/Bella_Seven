(function () {
  const STACK_KEY = "bellaNavBackStack";
  const GOING_BACK_KEY = "bellaNavGoingBack";

  function readStack() {
    try {
      const raw = sessionStorage.getItem(STACK_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeStack(stack) {
    try {
      sessionStorage.setItem(STACK_KEY, JSON.stringify(stack.slice(-20)));
    } catch {
      // Ignore sessionStorage restrictions
    }
  }

  function parseSameOriginReferrer() {
    if (!document.referrer) return null;
    try {
      const ref = new URL(document.referrer);
      if (ref.origin !== window.location.origin) return null;
      const currentUrl = window.location.pathname + window.location.search + window.location.hash;
      const refUrl = ref.pathname + ref.search + ref.hash;
      if (refUrl === currentUrl || ref.pathname === window.location.pathname) {
        return null;
      }
      if (ref.pathname.includes("login.html")) return null;
      return refUrl;
    } catch {
      return null;
    }
  }

  function isCartOrWishlistPath(urlWithQuery) {
    if (!urlWithQuery) return false;
    const p = urlWithQuery.split("?")[0].split("#")[0].toLowerCase();
    return p.endsWith("/cart.html") || p.endsWith("/wishlist.html");
  }

  function labelForPath(pathWithQuery) {
    if (!pathWithQuery) return "← Back to Home";
    const pathOnly = pathWithQuery.split("?")[0].split("#")[0].toLowerCase();
    if (pathOnly === "/" || pathOnly.endsWith("/index.html")) {
      return "← Back to Home";
    }
    if (pathOnly.endsWith("/shop.html")) return "← Back to Shop";
    if (pathOnly.endsWith("/category.html")) return "← Back to Category";
    if (pathOnly.endsWith("/product-detail-page.html")) {
      return "← Back to Product";
    }
    if (pathOnly.endsWith("/wishlist.html")) return "← Back to Wishlist";
    if (pathOnly.endsWith("/cart.html")) return "← Back to Cart";
    return "← Back";
  }

  function syncStackOnLoad() {
    let stack = readStack();
    let isGoingBackToCurrent = false;
    const currentUrl =
      window.location.pathname + window.location.search + window.location.hash;

    try {
      const expectedBackUrl = sessionStorage.getItem(GOING_BACK_KEY);
      sessionStorage.removeItem(GOING_BACK_KEY);
      if (
        expectedBackUrl &&
        (expectedBackUrl === currentUrl ||
          expectedBackUrl.split("#")[0] ===
            window.location.pathname + window.location.search)
      ) {
        isGoingBackToCurrent = true;
      }
    } catch {
      isGoingBackToCurrent = false;
    }

    if (isGoingBackToCurrent) {
      return stack;
    }

    const incoming = parseSameOriginReferrer();
    if (!incoming) {
      return stack;
    }

    if (!isCartOrWishlistPath(incoming)) {
      // Fresh entry from Home / Shop / Category / Product Detail
      stack = [incoming];
    } else {
      // Forward move between Cart <-> Wishlist: push unless already at top or causing cycle
      const existingIdx = stack.indexOf(incoming);
      if (existingIdx !== -1) {
        stack = stack.slice(0, existingIdx + 1);
      } else {
        stack.push(incoming);
      }
    }

    writeStack(stack);
    return stack;
  }

  syncStackOnLoad();

  window.goBackToPreviousPage = function () {
    const stack = readStack();
    if (stack.length > 0) {
      const targetUrl = stack.pop();
      writeStack(stack);
      try {
        sessionStorage.setItem(GOING_BACK_KEY, targetUrl);
      } catch {
        // Ignore sessionStorage restrictions
      }
      window.location.href = targetUrl;
      return;
    }

    if (window.history.length > 1 && document.referrer) {
      window.history.back();
      return;
    }
    window.location.href = "/";
  };

  window.goBackToProduct = window.goBackToPreviousPage;

  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("backToProductBtn");
    if (!btn) return;
    const stack = readStack();
    const topTarget = stack.length > 0 ? stack[stack.length - 1] : null;
    btn.textContent = labelForPath(topTarget);
  });
})();
