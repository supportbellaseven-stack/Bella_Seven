(function () {
  function getSellingPrice(product) {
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

  function formatINR(num) {
    const val = Number(num);
    if (!Number.isFinite(val)) return "₹0";
    return `₹${val.toLocaleString("en-IN")}`;
  }

  function buildProductShades(product) {
    const mainImg =
      (Array.isArray(product.images) && product.images.find(Boolean)) ||
      product.image ||
      "";
    const rawColors = Array.isArray(product.colors)
      ? product.colors.filter((c) => c && (c.name || c.hex))
      : [];

    if (rawColors.length === 0) return [];

    const whiteIdx = rawColors.findIndex(
      (c) =>
        (c.name || "").trim().toLowerCase() === "white" ||
        (mainImg && c.image && c.image === mainImg)
    );

    if (whiteIdx !== -1) {
      const existing = {
        name: rawColors[whiteIdx].name || "White",
        hex: rawColors[whiteIdx].hex || "#ffffff",
        image: rawColors[whiteIdx].image || mainImg,
      };
      const rest = rawColors.filter((_, i) => i !== whiteIdx);
      return [existing, ...rest];
    }

    if (mainImg) {
      return [{ name: "White", hex: "#ffffff", image: mainImg }, ...rawColors];
    }

    return rawColors;
  }

  function getCraftHighlight(product) {
    const details = product.details || {};
    const candidates = [
      details.plating,
      details.stone,
      details.finish,
      details.material,
    ];
    for (const raw of candidates) {
      const val = typeof raw === "string" ? raw.trim() : "";
      if (val && val.length >= 2 && val.length <= 26) {
        return val;
      }
    }
    return "";
  }

  function isProductWishlisted(productId) {
    try {
      const list = JSON.parse(localStorage.getItem("wishlist") || "[]");
      return Array.isArray(list) && list.some((w) => w && w._id === productId);
    } catch {
      return false;
    }
  }

  function create(product, options = {}) {
    const shades = buildProductShades(product);
    let activeShade = shades[0] || null;
    const defaultImg =
      (activeShade && activeShade.image) ||
      (Array.isArray(product.images) && product.images.find(Boolean)) ||
      product.image ||
      "/images/image/no-image.png";

    const card = document.createElement("article");
    card.className = "b7-product-card";

    const detailUrl = `/product-detail-page.html?id=${encodeURIComponent(product._id || "")}`;
    card.addEventListener("click", () => {
      const shadeParam =
        activeShade && activeShade.name
          ? `&shade=${encodeURIComponent(activeShade.name)}`
          : "";
      window.location.href = `${detailUrl}${shadeParam}`;
    });

    // 1. Media Container
    const media = document.createElement("div");
    media.className = "b7-card-media";

    const img = document.createElement("img");
    img.className = "b7-card-img";
    img.src = defaultImg;
    img.alt = product.name || "Bella Seven Jewellery";
    img.loading = "lazy";
    img.onerror = function () {
      this.onerror = null;
      this.src = "/images/image/no-image.png";
    };
    media.appendChild(img);

    // Top-left minimal tags
    const badges = document.createElement("div");
    badges.className = "b7-card-badges";
    if (Number(product.stock) <= 0) {
      const sBadge = document.createElement("span");
      sBadge.className = "b7-card-badge sold-out";
      sBadge.textContent = "Sold Out";
      badges.appendChild(sBadge);
    } else {
      if (product.isBestSeller) {
        const bBadge = document.createElement("span");
        bBadge.className = "b7-card-badge best";
        bBadge.textContent = "Best Seller";
        badges.appendChild(bBadge);
      }
      if (product.isNewArrival) {
        const nBadge = document.createElement("span");
        nBadge.className = "b7-card-badge new";
        nBadge.textContent = "New";
        badges.appendChild(nBadge);
      }
    }
    if (badges.children.length > 0) {
      media.appendChild(badges);
    }

    // Top-right Wishlist Heart Circle
    const wishlisted = isProductWishlisted(product._id);
    const wishBtn = document.createElement("button");
    wishBtn.type = "button";
    wishBtn.className = `b7-card-wishlist${wishlisted ? " active" : ""}`;
    wishBtn.setAttribute("aria-label", "Toggle Wishlist");
    wishBtn.textContent = wishlisted ? "♥" : "♡";
    wishBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (typeof options.onToggleWishlist === "function") {
        options.onToggleWishlist(wishBtn, product);
      } else if (typeof window.toggleWishlist === "function") {
        window.toggleWishlist(wishBtn, product);
      }
    });
    media.appendChild(wishBtn);

    // Docked Hover Quick Add Button (unless explicitly hidden)
    if (!options.hideQuickAdd) {
      const quickBtn = document.createElement("button");
      quickBtn.type = "button";
      quickBtn.className = "b7-card-quick-add";
      if (Number(product.stock) <= 0) {
        quickBtn.disabled = true;
        quickBtn.textContent = "Out of Stock";
      } else {
        quickBtn.textContent = "Add to Cart";
        quickBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const enriched = activeShade
            ? {
                ...product,
                selectedColor: activeShade.name || "",
                images: activeShade.image
                  ? [activeShade.image, ...(Array.isArray(product.images) ? product.images : [])]
                  : product.images,
              }
            : product;
          if (typeof options.onAddToCart === "function") {
            options.onAddToCart(enriched);
          } else if (typeof window.addToCart === "function") {
            window.addToCart(enriched);
          }
        });
      }
      media.appendChild(quickBtn);
    }

    // 2. Centered Editorial Body
    const body = document.createElement("div");
    body.className = "b7-card-body";

    const title = document.createElement("h3");
    title.className = "b7-card-title";
    title.textContent = product.name || "Bella Seven Creation";
    body.appendChild(title);

    // Price Row
    const original = Number(product.price);
    const selling = getSellingPrice(product);
    const priceRow = document.createElement("p");
    priceRow.className = "b7-card-price";

    const currentSpan = document.createElement("span");
    currentSpan.className = "b7-price-current";
    currentSpan.textContent = formatINR(selling);
    priceRow.appendChild(currentSpan);

    if (selling < original && original > 0) {
      const origDel = document.createElement("del");
      origDel.className = "b7-price-original";
      origDel.textContent = formatINR(original);
      priceRow.appendChild(origDel);

      const pct = Math.round(((original - selling) / original) * 100);
      if (pct > 0) {
        const saveSpan = document.createElement("span");
        saveSpan.className = "b7-price-save";
        saveSpan.textContent = `${pct}% OFF`;
        priceRow.appendChild(saveSpan);
      }
    }
    body.appendChild(priceRow);

    // Classic Specification / Meta Line + Boxed Chip
    const stock = Number(product.stock || 0);
    const cat = (product.category || "Jewellery").trim();
    const craft = getCraftHighlight(product);
    const metaParts = [cat];
    if (craft) metaParts.push(craft);
    else if (shades.length > 1) metaParts.push(`${shades.length} Shades`);
    else metaParts.push("Handcrafted");

    const metaRow = document.createElement("div");
    metaRow.className = "b7-card-meta";

    const metaText = document.createElement("span");
    metaText.className = "b7-card-meta-text";
    metaText.textContent = metaParts.join(" · ");
    metaRow.appendChild(metaText);

    const metaChip = document.createElement("span");
    metaChip.className = "b7-card-meta-chip";
    if (stock <= 0) {
      metaChip.textContent = "Out of Stock";
    } else if (stock <= 5) {
      metaChip.classList.add("low-stock");
      metaChip.textContent = `Only ${stock} left ›`;
    } else {
      metaChip.textContent = "Shop Now ›";
    }
    metaRow.appendChild(metaChip);
    body.appendChild(metaRow);

    // Interactive Shades / Color Swatches
    if (shades.length > 0) {
      const shadesWrap = document.createElement("div");
      shadesWrap.className = "b7-card-shades-wrap";

      const dotsRow = document.createElement("div");
      dotsRow.className = "b7-card-shades";

      const shadeCaption = document.createElement("span");
      shadeCaption.className = "b7-shade-caption";
      const updateCaption = (shade) => {
        shadeCaption.replaceChildren();
        const label = document.createTextNode(
          shades.length > 1 ? `Shade (${shades.length}): ` : "Shade: "
        );
        const strong = document.createElement("strong");
        strong.textContent = shade?.name || "Classic";
        shadeCaption.append(label, strong);
      };
      updateCaption(activeShade);

      shades.forEach((shade, idx) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = `b7-shade-dot${idx === 0 ? " active" : ""}`;
        dot.style.backgroundColor = shade.hex || "#0f2a25";
        dot.title = shade.name || `Shade ${idx + 1}`;
        dot.setAttribute("aria-label", `Select shade ${shade.name || idx + 1}`);

        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          activeShade = shade;
          dotsRow
            .querySelectorAll(".b7-shade-dot")
            .forEach((el) => el.classList.toggle("active", el === dot));
          if (shade.image) {
            img.src = shade.image;
          }
          updateCaption(shade);
        });

        dotsRow.appendChild(dot);
      });

      shadesWrap.append(dotsRow, shadeCaption);
      body.appendChild(shadesWrap);
    }

    card.append(media, body);
    return card;
  }

  window.BellaProductCard = {
    create,
    getSellingPrice,
    formatINR,
    buildProductShades,
  };
})();

