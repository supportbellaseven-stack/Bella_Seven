(function () {
  async function loadDynamicSitePage() {
    const slug = (document.body?.dataset?.pageSlug || "").trim().toLowerCase();
    if (!slug) return;

    try {
      const res = await fetch(`/api/pages/${encodeURIComponent(slug)}`);
      const data = await res.json();
      if (!res.ok || !data.success || !data.page) return;

      const page = data.page;

      if (page.title) {
        document.title = `${page.title} | Bella Seven`;
      }

      const eyebrowEl = document.getElementById("pageEyebrow");
      const titleEl = document.getElementById("pageTitle");
      const subtitleEl = document.getElementById("pageSubtitle");
      const updatedEl = document.getElementById("pageLastUpdated");
      const container = document.getElementById("policySectionsContainer");

      if (eyebrowEl) {
        eyebrowEl.textContent = page.eyebrow || "";
        eyebrowEl.style.display = page.eyebrow ? "inline-block" : "none";
      }

      if (titleEl && page.title) {
        titleEl.textContent = page.title;
      }

      if (subtitleEl) {
        subtitleEl.textContent = page.subtitle || "";
        subtitleEl.style.display = page.subtitle ? "block" : "none";
      }

      if (updatedEl) {
        updatedEl.textContent = page.lastUpdated || "";
        updatedEl.style.display = page.lastUpdated ? "inline-block" : "none";
      }

      if (container && Array.isArray(page.sections) && page.sections.length > 0) {
        container.replaceChildren();

        page.sections.forEach((sec) => {
          const card = document.createElement("div");
          card.className = "policy-card";

          if (sec.heading) {
            const h2 = document.createElement("h2");
            h2.textContent = sec.heading;
            card.appendChild(h2);
          }

          if (sec.body) {
            sec.body
              .split(/\n{2,}/)
              .map((p) => p.trim())
              .filter(Boolean)
              .forEach((para) => {
                const p = document.createElement("p");
                p.textContent = para;
                card.appendChild(p);
              });
          }

          if (Array.isArray(sec.bullets) && sec.bullets.length > 0) {
            const ul = document.createElement("ul");
            ul.className = "policy-list";
            sec.bullets.forEach((b) => {
              const li = document.createElement("li");
              li.textContent = b;
              ul.appendChild(li);
            });
            card.appendChild(ul);
          }

          container.appendChild(card);
        });
      }
    } catch (err) {
      console.error("Failed to load dynamic page:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadDynamicSitePage);
  } else {
    loadDynamicSitePage();
  }
})();

