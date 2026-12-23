// Shared rich product details & Size & Fit editor helpers for Add / Edit Product

const DEFAULT_LEFT_SPEC_PLACEHOLDERS = [
  ["Weight", "e.g. 63g"],
  ["Length", "e.g. 22cm without adjustable Thread"],
  ["Width", "e.g. 4.5 cm"],
  ["Closure", "e.g. Thread / Lock"],
];

const DEFAULT_RIGHT_SPEC_PLACEHOLDERS = [
  ["Weight", "e.g. 26g"],
  ["Length", "e.g. 4.5 cm"],
  ["Width", "e.g. 3 cm"],
  ["Push Type", "e.g. Push"],
];

function addColorRow(name = "", hex = "#0f2a25", image = "") {
  const list = document.getElementById("colorRows");
  if (!list) return;
  const row = document.createElement("div");
  row.className = "color-row shade-card";

  const topLine = document.createElement("div");
  topLine.className = "shade-top-line";

  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.className = "shade-name-input";
  nameInput.placeholder = "Shade Name (e.g. Emerald Green)";
  nameInput.value = name;

  const colorPicker = document.createElement("input");
  colorPicker.type = "color";
  colorPicker.value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#0f2a25";

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "btn-small-danger";
  removeBtn.textContent = "Remove";
  removeBtn.addEventListener("click", () => row.remove());

  topLine.append(nameInput, colorPicker, removeBtn);

  const mediaLine = document.createElement("div");
  mediaLine.className = "shade-media-line";

  const thumb = document.createElement("img");
  thumb.className = "shade-thumb";
  thumb.alt = "Shade image preview";
  if (image) {
    thumb.src = image;
    thumb.style.display = "block";
  } else {
    thumb.style.display = "none";
  }

  const urlInput = document.createElement("input");
  urlInput.type = "text";
  urlInput.className = "shade-image-url";
  urlInput.placeholder = "Shade Image URL (or upload →)";
  urlInput.value = image || "";
  urlInput.addEventListener("input", () => {
    const val = urlInput.value.trim();
    if (val) {
      thumb.src = val;
      thumb.style.display = "block";
    } else {
      thumb.style.display = "none";
    }
  });

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/jpeg,image/png,image/webp,image/avif";
  fileInput.style.display = "none";

  const uploadBtn = document.createElement("button");
  uploadBtn.type = "button";
  uploadBtn.className = "btn-small-secondary";
  uploadBtn.textContent = image ? "Change Photo" : "Upload Shade Photo";
  uploadBtn.addEventListener("click", () => fileInput.click());

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const token = localStorage.getItem("adminToken");
    if (!token) {
      alert("Please login as admin again.");
      return;
    }

    uploadBtn.disabled = true;
    uploadBtn.textContent = "Uploading...";
    window.bellaUploadingShadeCount = (window.bellaUploadingShadeCount || 0) + 1;
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/products/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem("adminLoggedIn");
        localStorage.removeItem("adminToken");
        alert("Admin session expired. Please login again.");
        window.location.href = "admin-login.html";
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.message || "Upload failed");
      }
      urlInput.value = data.url;
      thumb.src = data.url;
      thumb.style.display = "block";
      uploadBtn.textContent = "Photo Ready ✓";
    } catch (err) {
      console.error("Shade upload error:", err);
      alert(err.message || "Shade image upload failed.");
      uploadBtn.textContent = "Upload Shade Photo";
    } finally {
      window.bellaUploadingShadeCount = Math.max(
        0,
        (window.bellaUploadingShadeCount || 1) - 1,
      );
      uploadBtn.disabled = false;
      fileInput.value = "";
    }
  });

  mediaLine.append(thumb, urlInput, uploadBtn, fileInput);
  row.append(topLine, mediaLine);
  list.appendChild(row);
}

function collectColors() {
  const rows = document.querySelectorAll("#colorRows .color-row");
  const colors = [];
  rows.forEach((row) => {
    const textInput =
      row.querySelector(".shade-name-input") ||
      row.querySelector('input[type="text"]');
    const picker = row.querySelector('input[type="color"]');
    const urlInput = row.querySelector(".shade-image-url");
    const name = textInput ? textInput.value.trim() : "";
    const hex = picker ? picker.value : "#0f2a25";
    const image = urlInput ? urlInput.value.trim() : "";
    if (name) {
      colors.push({ name, hex, image });
    }
  });
  return colors;
}

function parseKeyValueLine(line) {
  const str = typeof line === "string" ? line.trim() : "";
  if (!str) return { label: "", value: "" };
  const colonIdx = str.indexOf(":");
  if (colonIdx > 0) {
    return {
      label: str.slice(0, colonIdx).trim(),
      value: str.slice(colonIdx + 1).trim(),
    };
  }
  return { label: "", value: str };
}

function addSpecRow(
  containerId,
  label = "",
  value = "",
  labelPlaceholder = "Label (e.g. Weight)",
  valuePlaceholder = "Value (e.g. 63g)",
) {
  const list = document.getElementById(containerId);
  if (!list) return;

  const row = document.createElement("div");
  row.className = "spec-row";

  const labelInput = document.createElement("input");
  labelInput.type = "text";
  labelInput.className = "spec-key-input";
  labelInput.placeholder = labelPlaceholder;
  labelInput.value = label;

  const valInput = document.createElement("input");
  valInput.type = "text";
  valInput.className = "spec-val-input";
  valInput.placeholder = valuePlaceholder;
  valInput.value = value;

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "btn-small-danger";
  removeBtn.textContent = "✕";
  removeBtn.title = "Remove row";
  removeBtn.addEventListener("click", () => row.remove());

  row.append(labelInput, valInput, removeBtn);
  list.appendChild(row);
}

function addExtraDetailRow(label = "", value = "") {
  addSpecRow(
    "extraDetailRows",
    label,
    value,
    "Detail Title (e.g. Occasion)",
    "Detail Value (e.g. Bridal & Festive)",
  );
}

function renderSpecRowList(containerId, specs, defaultPlaceholders) {
  const list = document.getElementById(containerId);
  if (!list) return;
  list.replaceChildren();

  const items = Array.isArray(specs) ? specs.filter(Boolean) : [];
  if (items.length > 0) {
    items.forEach((line) => {
      const { label, value } = parseKeyValueLine(line);
      addSpecRow(containerId, label, value);
    });
  } else if (Array.isArray(defaultPlaceholders)) {
    defaultPlaceholders.forEach(([lblPh, valPh]) => {
      addSpecRow(containerId, "", "", lblPh, valPh);
    });
  }
}

function collectSpecRows(containerId) {
  const rows = document.querySelectorAll(`#${containerId} .spec-row`);
  const result = [];
  rows.forEach((row) => {
    const k = row.querySelector(".spec-key-input")?.value.trim() || "";
    const v = row.querySelector(".spec-val-input")?.value.trim() || "";
    if (!k && !v) return;
    if (k && v) {
      result.push(`${k}: ${v}`);
    } else {
      result.push(k || v);
    }
  });
  return result;
}

function fillSampleSizeFit(type = "choker") {
  const leftTitle = document.getElementById("sizeLeftTitle");
  const rightTitle = document.getElementById("sizeRightTitle");
  if (type === "ring") {
    if (leftTitle) leftTitle.value = "Ring Dimensions";
    if (rightTitle) rightTitle.value = "Fit & Sizing";
    renderSpecRowList("leftSpecRows", [
      "Weight: 18g",
      "Top Motif Diameter: 4.2 cm",
      "Band Width: 0.4 cm",
    ]);
    renderSpecRowList("rightSpecRows", [
      "Ring Size: Free Size (Adjustable)",
      "Fit Range: US 5 – US 9",
      "Inner Finish: Smooth Skin-Safe Polish",
    ]);
  } else if (type === "bangles") {
    if (leftTitle) leftTitle.value = "Bangle Dimensions";
    if (rightTitle) rightTitle.value = "Fit & Sizing";
    renderSpecRowList("leftSpecRows", [
      "Weight: 48g (Set)",
      "Inner Diameter: 5.7 cm (2.4 Size)",
      "Width: 1.2 cm",
      "Circumference: 17.9 cm",
    ]);
    renderSpecRowList("rightSpecRows", [
      "Bangle Size: 2.4 / 2.6 / 2.8",
      "Closure: Openable / Slip-On",
      "Inner Finish: Smooth Skin-Safe Polish",
    ]);
  } else {
    if (leftTitle) leftTitle.value = "Necklace";
    if (rightTitle) rightTitle.value = "Earrings";
    renderSpecRowList("leftSpecRows", [
      "Weight: 63g",
      "Length: 22cm without adjustable Thread",
      "Width: 4.5 cm",
      "Closure: Thread / Lock",
    ]);
    renderSpecRowList("rightSpecRows", [
      "Weight: 26g",
      "Length: 4.5 cm",
      "Width: 3 cm",
      "Push Type: Push",
      "Back Support: No",
    ]);
  }
}

const DETAIL_DROPDOWN_CONFIG = [
  {
    inputId: "detailMaterial",
    options: [
      "Copper based Alloy",
      "Brass",
      "Alloy",
      "Copper",
      "925 Sterling Silver",
      "Stainless Steel",
      "Zinc Alloy",
      "German Silver",
      "Mixed Metal",
      "Wood / Lac",
      "Thread / Fabric",
    ],
  },
  {
    inputId: "detailPlating",
    options: [
      "22K Gold Plated",
      "18K Gold Plated",
      "Antique Gold",
      "Gold Plated",
      "Rose Gold Plated",
      "Rhodium / Silver Plated",
      "Matte Gold",
      "Oxidised Silver",
      "Oxidised Gold",
      "Two-Tone Plated",
      "Black Polish",
      "No Plating",
    ],
  },
  {
    inputId: "detailStone",
    options: [
      "Kundan",
      "Kundan, Imitation Stones",
      "American Diamond (AD / CZ)",
      "Polki",
      "Pearl",
      "Kundan & Pearls",
      "Meenakari / Enamel",
      "Semi-Precious Stones",
      "Emerald / Green Beads",
      "Ruby / Maroon Beads",
      "Crystal / Rhinestone",
      "Moti & Beads",
      "No Stone",
    ],
  },
];

function closeAllRichCombos(exceptCombo = null) {
  document.querySelectorAll(".rich-combo.is-open").forEach((el) => {
    if (el !== exceptCombo) el.classList.remove("is-open");
  });
}

function initDetailDropdowns() {
  DETAIL_DROPDOWN_CONFIG.forEach((cfg) => {
    const input = document.getElementById(cfg.inputId);
    if (!input || input.dataset.comboInit === "1") return;
    input.dataset.comboInit = "1";

    const combo = document.createElement("div");
    combo.className = "rich-combo";
    input.parentNode.insertBefore(combo, input);
    combo.appendChild(input);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "rich-combo-toggle";
    toggleBtn.setAttribute("aria-label", "Toggle suggestions");
    toggleBtn.innerHTML = "▾";

    const menu = document.createElement("div");
    menu.className = "rich-combo-menu";

    combo.append(toggleBtn, menu);

    function renderMenu(filterText = "") {
      menu.replaceChildren();
      const q = filterText.trim().toLowerCase();
      const matches = q
        ? cfg.options.filter((opt) => opt.toLowerCase().includes(q))
        : cfg.options;

      if (matches.length === 0) {
        combo.classList.remove("is-open");
        return;
      }

      matches.forEach((opt) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "rich-combo-option";
        if (input.value.trim().toLowerCase() === opt.toLowerCase()) {
          item.classList.add("is-selected");
        }
        item.textContent = opt;
        item.addEventListener("mousedown", (e) => {
          e.preventDefault();
          input.value = opt;
          combo.classList.remove("is-open");
        });
        menu.appendChild(item);
      });

      closeAllRichCombos(combo);
      combo.classList.add("is-open");
    }

    input.addEventListener("focus", () => {
      renderMenu("");
    });

    input.addEventListener("input", () => {
      renderMenu(input.value);
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        combo.classList.remove("is-open");
      }
    });

    toggleBtn.addEventListener("mousedown", (e) => {
      e.preventDefault();
    });

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (combo.classList.contains("is-open")) {
        combo.classList.remove("is-open");
      } else {
        renderMenu("");
        input.focus();
      }
    });
  });

  if (!window.__bellaRichComboDocBound) {
    window.__bellaRichComboDocBound = true;
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".rich-combo")) {
        closeAllRichCombos();
      }
    });
  }
}

function collectRichFields() {
  return {
    description: document.getElementById("description")?.value.trim() || "",
    colors: collectColors(),
    details: {
      material: document.getElementById("detailMaterial")?.value.trim() || "",
      plating: document.getElementById("detailPlating")?.value.trim() || "",
      stone: document.getElementById("detailStone")?.value.trim() || "",
      finish: document.getElementById("detailFinish")?.value.trim() || "",
      inTheBox: document.getElementById("detailInTheBox")?.value.trim() || "",
      extra: collectSpecRows("extraDetailRows"),
    },
    sizeAndFit: {
      leftTitle: document.getElementById("sizeLeftTitle")?.value.trim() || "",
      leftSpecs: collectSpecRows("leftSpecRows"),
      rightTitle: document.getElementById("sizeRightTitle")?.value.trim() || "",
      rightSpecs: collectSpecRows("rightSpecRows"),
      note: document.getElementById("sizeNote")?.value.trim() || "",
    },
    shippingAndReturn:
      document.getElementById("shippingAndReturn")?.value.trim() || "",
    jewelleryCare:
      document.getElementById("jewelleryCare")?.value.trim() || "",
    additionalInfo:
      document.getElementById("additionalInfo")?.value.trim() || "",
  };
}

function populateRichFields(product = {}) {
  initDetailDropdowns();
  const descEl = document.getElementById("description");
  if (descEl) descEl.value = product.description || "";

  const colorList = document.getElementById("colorRows");
  if (colorList) {
    colorList.replaceChildren();
    (Array.isArray(product.colors) ? product.colors : []).forEach((c) =>
      addColorRow(c?.name || "", c?.hex || "#0f2a25", c?.image || ""),
    );
  }

  const d = product.details || {};
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v || "";
  };

  setVal("detailMaterial", d.material);
  setVal("detailPlating", d.plating);
  setVal("detailStone", d.stone);
  setVal("detailFinish", d.finish);
  setVal("detailInTheBox", d.inTheBox);
  renderSpecRowList("extraDetailRows", d.extra || [], []);

  const saf = product.sizeAndFit || {};
  setVal("sizeLeftTitle", saf.leftTitle || "Necklace");
  setVal("sizeRightTitle", saf.rightTitle || "Earrings");
  renderSpecRowList(
    "leftSpecRows",
    saf.leftSpecs || [],
    DEFAULT_LEFT_SPEC_PLACEHOLDERS,
  );
  renderSpecRowList(
    "rightSpecRows",
    saf.rightSpecs || [],
    DEFAULT_RIGHT_SPEC_PLACEHOLDERS,
  );
  setVal("sizeNote", saf.note);

  setVal("shippingAndReturn", product.shippingAndReturn);
  setVal("jewelleryCare", product.jewelleryCare);
  setVal("additionalInfo", product.additionalInfo);
}

function resetRichFields() {
  populateRichFields({
    sizeAndFit: { leftTitle: "Necklace", rightTitle: "Earrings" },
  });
}

// Initialize blank Size & Fit placeholder rows and detail dropdowns on Add/Edit Product page
document.addEventListener("DOMContentLoaded", () => {
  initDetailDropdowns();
  const leftList = document.getElementById("leftSpecRows");
  const rightList = document.getElementById("rightSpecRows");
  if (leftList && leftList.children.length === 0) {
    renderSpecRowList("leftSpecRows", [], DEFAULT_LEFT_SPEC_PLACEHOLDERS);
  }
  if (rightList && rightList.children.length === 0) {
    renderSpecRowList("rightSpecRows", [], DEFAULT_RIGHT_SPEC_PLACEHOLDERS);
  }
});

