/* ============================================= */
/* BELLA SEVEN - FLOATING AI CHAT WIDGET         */
/* ============================================= */
(function () {
  if (window.__bellaAiChatInitialized) return;
  if (window.location.pathname.includes("/admin")) return;
  window.__bellaAiChatInitialized = true;

  const CSS_HREF = "/css/ai-chat.css?v=20261203a";
  if (!document.querySelector('link[href*="/css/ai-chat.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = CSS_HREF;
    document.head.appendChild(link);
  }

  const chatHistory = [];
  let isSending = false;

  function createBubbleRow(role, text, extras = {}) {
    const row = document.createElement("div");
    row.className = `ai-chat-bubble-row ${role}`;

    const bubble = document.createElement("div");
    bubble.className = "ai-chat-bubble";
    bubble.textContent = text;
    row.appendChild(bubble);

    if (Array.isArray(extras.products) && extras.products.length > 0) {
      const list = document.createElement("div");
      list.className = "ai-chat-products";

      extras.products.forEach((p) => {
        const card = document.createElement("a");
        card.className = "ai-chat-product-card";
        card.href = p.url || `/product-detail-page.html?id=${encodeURIComponent(p._id)}`;

        const img = document.createElement("img");
        img.src = p.image || "/images/image/no-image.png";
        img.alt = p.name || "Jewellery";

        const meta = document.createElement("div");
        meta.className = "ai-chat-product-meta";

        const name = document.createElement("span");
        name.className = "ai-chat-product-name";
        name.textContent = p.name || "Bella Seven Jewellery";

        const price = document.createElement("span");
        price.className = "ai-chat-product-price";
        price.textContent = `₹${Number(p.sellingPrice ?? p.price ?? 0).toLocaleString("en-IN")}`;

        const cta = document.createElement("span");
        cta.className = "ai-chat-product-cta";
        cta.textContent = "View →";

        meta.append(name, price);
        card.append(img, meta, cta);
        list.appendChild(card);
      });

      row.appendChild(list);
    }

    if (Array.isArray(extras.links) && extras.links.length > 0) {
      const linksWrap = document.createElement("div");
      linksWrap.className = "ai-chat-links";
      extras.links.forEach((lnk) => {
        const a = document.createElement("a");
        a.className = "ai-chat-link-chip";
        a.href = lnk.url || "/shop.html";
        a.textContent = lnk.label || "Explore";
        linksWrap.appendChild(a);
      });
      row.appendChild(linksWrap);
    }

    return row;
  }

  function renderSuggestions(container, items, onPick) {
    container.replaceChildren();
    (items || []).forEach((label) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ai-chat-chip";
      btn.textContent = label;
      btn.addEventListener("click", () => onPick(label));
      container.appendChild(btn);
    });
  }

  function mountWidget() {
    if (document.getElementById("bellaAiChatLauncher")) return;

    // Floating dark pill button matching "Chat" launcher
    const launcher = document.createElement("button");
    launcher.type = "button";
    launcher.id = "bellaAiChatLauncher";
    launcher.className = "ai-chat-launcher";
    launcher.setAttribute("aria-label", "Open Bella Seven AI Chat");
    launcher.innerHTML = '<i class="fa-regular fa-comment-dots"></i><span>Chat</span>';

    const panel = document.createElement("section");
    panel.id = "bellaAiChatPanel";
    panel.className = "ai-chat-panel";
    panel.setAttribute("aria-label", "Bella Seven AI Assistant");
    panel.innerHTML = `
      <div class="ai-chat-header">
        <div class="ai-chat-header-info">
          <div class="ai-chat-avatar"><i class="fa-solid fa-wand-magic-sparkles"></i></div>
          <div>
            <h3 class="ai-chat-title">Bella Seven AI</h3>
            <p class="ai-chat-subtitle">Jewellery Stylist &amp; Store Assistant</p>
          </div>
        </div>
        <button type="button" class="ai-chat-close" id="bellaAiChatClose" aria-label="Close chat">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div class="ai-chat-messages" id="bellaAiMessages"></div>
      <div class="ai-chat-suggestions" id="bellaAiSuggestions"></div>
      <form class="ai-chat-form" id="bellaAiForm">
        <input
          type="text"
          id="bellaAiInput"
          class="ai-chat-input"
          placeholder="Ask about rings, offers, blogs..."
          autocomplete="off"
        />
        <button type="submit" id="bellaAiSendBtn" class="ai-chat-send" aria-label="Send message">
          <i class="fa-solid fa-paper-plane"></i>
        </button>
      </form>
    `;

    document.body.append(launcher, panel);

    const messagesEl = document.getElementById("bellaAiMessages");
    const suggestionsEl = document.getElementById("bellaAiSuggestions");
    const formEl = document.getElementById("bellaAiForm");
    const inputEl = document.getElementById("bellaAiInput");
    const sendBtn = document.getElementById("bellaAiSendBtn");
    const closeBtn = document.getElementById("bellaAiChatClose");

    const initialSuggestions = [
      "Best Sellers",
      "Rings under ₹1000",
      "Active Coupons",
      "Jewellery Blogs",
      "Shipping & Size Guide",
    ];

    messagesEl.appendChild(
      createBubbleRow(
        "assistant",
        "Hi! Welcome to Bella Seven ✨ Ask me for jewellery suggestions, active coupon codes, ring sizes, or styling blogs.",
        { links: [{ label: "Explore Shop", url: "/shop.html" }, { label: "Read Blogs", url: "/blogs.html" }] },
      ),
    );

    const sendMessage = async (text) => {
      const msg = (text || "").trim();
      if (!msg || isSending) return;
      isSending = true;
      sendBtn.disabled = true;

      messagesEl.appendChild(createBubbleRow("user", msg));
      chatHistory.push({ role: "user", text: msg });

      const typingRow = createBubbleRow("assistant", "Thinking...");
      messagesEl.appendChild(typingRow);
      messagesEl.scrollTop = messagesEl.scrollHeight;

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: msg, history: chatHistory.slice(-6) }),
        });
        const data = await res.json();
        typingRow.remove();

        if (!res.ok || !data.success) {
          throw new Error(data.message || "Unable to reply right now.");
        }

        const replyText = data.reply || "Here is what I found for you!";
        chatHistory.push({ role: "assistant", text: replyText });
        messagesEl.appendChild(
          createBubbleRow("assistant", replyText, {
            products: data.products,
            links: data.links,
          }),
        );

        if (Array.isArray(data.suggestions) && data.suggestions.length) {
          renderSuggestions(suggestionsEl, data.suggestions, sendMessage);
        }
      } catch (err) {
        typingRow.remove();
        messagesEl.appendChild(
          createBubbleRow(
            "assistant",
            err.message || "Sorry, something went wrong. Please try again.",
          ),
        );
      } finally {
        isSending = false;
        sendBtn.disabled = false;
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
    };

    renderSuggestions(suggestionsEl, initialSuggestions, sendMessage);

    const togglePanel = (forceOpen) => {
      const next = typeof forceOpen === "boolean" ? forceOpen : !panel.classList.contains("is-open");
      panel.classList.toggle("is-open", next);
      if (next) {
        setTimeout(() => inputEl.focus(), 60);
      }
    };

    launcher.addEventListener("click", () => togglePanel());
    closeBtn.addEventListener("click", () => togglePanel(false));

    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = inputEl.value.trim();
      if (!val) return;
      inputEl.value = "";
      sendMessage(val);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountWidget);
  } else {
    mountWidget();
  }
})();

