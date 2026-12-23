/* ============================================= */
/* BELLA SEVEN - BLOGS & BLOG DETAIL STOREFRONT  */
/* ============================================= */

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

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
  window.location.reload();
}

function initSidebarAuth() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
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
    if (user) {
      authActionArea.innerHTML = `
        <a href="#" onclick="logout(); return false;">
          <i class="fa-solid fa-right-from-bracket"></i>
          Logout
        </a>
      `;
    } else {
      authActionArea.innerHTML = `
        <a href="/pages/login.html" data-page="login">
          <i class="fa-solid fa-right-to-bracket"></i>
          Login
        </a>
      `;
    }
  }
}

function updateStoreCounts() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];

  const totalQty = cart.reduce(
    (sum, item) => sum + Number(item.qty || item.quantity || 1),
    0,
  );

  const floatingCartCount = document.getElementById("cartCount");
  if (floatingCartCount) floatingCartCount.textContent = totalQty;

  const sidebarCartBadge = document.getElementById("cartBadge");
  if (sidebarCartBadge) sidebarCartBadge.textContent = totalQty;

  const sidebarWishlistBadge = document.getElementById("wishlistBadge");
  if (sidebarWishlistBadge) sidebarWishlistBadge.textContent = wishlist.length;

  const floatingWishlistCount = document.getElementById("wishlistCount");
  if (floatingWishlistCount) floatingWishlistCount.textContent = wishlist.length;
}

async function subscribeNewsletter() {
  const emailInput = document.getElementById("newsletterEmail");
  const email = (emailInput?.value || "").trim();
  if (!email || !email.includes("@")) {
    showToast("Please enter a valid email address");
    return;
  }

  try {
    const res = await fetch("/api/newsletter/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    showToast(data.message || "Subscribed!");
    if (data.success && emailInput) emailInput.value = "";
  } catch (err) {
    console.error("Newsletter subscribe error:", err);
    showToast("Something went wrong");
  }
}

function syncTopHeaderOffset() {
  const nav = document.querySelector(".navbar");
  const offerBar = document.getElementById("homepageOfferBar");
  const mainEl = document.getElementById("blogPageMain");
  if (!mainEl || !nav) return;

  const navHeight = nav.getBoundingClientRect().height || 100;
  const offerVisible =
    offerBar && window.getComputedStyle(offerBar).display !== "none";
  const offerHeight = offerVisible
    ? offerBar.getBoundingClientRect().height || 38
    : 0;
  const extraSpace = mainEl.dataset.pageMode === "detail" ? 0 : 12;

  mainEl.style.paddingTop = `${Math.round(navHeight + offerHeight + extraSpace)}px`;
}

function formatBlogDate(dateStr) {
  const d = dateStr ? new Date(dateStr) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function appendParagraphs(container, text) {
  if (!container || !text) return;
  const blocks = String(text)
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  blocks.forEach((line) => {
    const p = document.createElement("p");
    p.textContent = line;
    container.appendChild(p);
  });
}

/* ===== ALL BLOGS PAGE ===== */
async function initAllBlogsPage() {
  const params = new URLSearchParams(window.location.search);
  let activeTag = (params.get("tag") || "").trim();

  const statusEl = document.getElementById("blogsListStatus");
  const gridEl = document.getElementById("allBlogsGrid");
  const searchInput = document.getElementById("blogSearchInput");
  const tagPill = document.getElementById("activeTagPill");
  const tagLabel = document.getElementById("activeTagLabel");
  const clearTagBtn = document.getElementById("clearTagBtn");

  let allBlogs = [];

  const renderGrid = () => {
    const query = (searchInput?.value || "").trim().toLowerCase();
    const filtered = allBlogs.filter((blog) => {
      if (!query) return true;
      const haystack = [
        blog.title,
        blog.category,
        blog.intro,
        ...(Array.isArray(blog.tags) ? blog.tags : []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });

    gridEl.replaceChildren();

    if (filtered.length === 0) {
      statusEl.textContent = "No blog stories found matching your filter.";
      statusEl.style.display = "block";
      return;
    }

    statusEl.style.display = "none";

    filtered.forEach((blog) => {
      const card = document.createElement("a");
      card.className = "all-blog-card";
      card.href = `/blog-detail.html?id=${encodeURIComponent(blog.slug || blog._id)}`;

      const thumb = document.createElement("div");
      thumb.className = "all-blog-thumb";
      const img = document.createElement("img");
      img.src = blog.coverImage || "/images/image/no-image.png";
      img.alt = blog.title || "Bella Seven Blog";
      img.loading = "lazy";
      thumb.appendChild(img);

      const meta = document.createElement("p");
      meta.className = "all-blog-meta";
      const dateText = formatBlogDate(blog.publishedAt || blog.createdAt);
      meta.textContent = [blog.category || "Jewellery", dateText]
        .filter(Boolean)
        .join(" · ");

      const title = document.createElement("h2");
      title.className = "all-blog-title";
      title.textContent = blog.title || "";

      const excerpt = document.createElement("p");
      excerpt.className = "all-blog-excerpt";
      excerpt.textContent = blog.intro || "";

      card.append(thumb, meta, title, excerpt);
      gridEl.appendChild(card);
    });
  };

  const fetchBlogs = async () => {
    statusEl.textContent = "Loading Bella Seven stories...";
    statusEl.style.display = "block";
    gridEl.replaceChildren();

    if (activeTag && tagPill && tagLabel) {
      tagLabel.textContent = `Tag: ${activeTag}`;
      tagPill.style.display = "inline-flex";
    } else if (tagPill) {
      tagPill.style.display = "none";
    }

    try {
      const apiUrl = activeTag
        ? `/api/blogs?tag=${encodeURIComponent(activeTag)}`
        : "/api/blogs";
      const res = await fetch(apiUrl);
      const data = await res.json();
      allBlogs = Array.isArray(data.blogs) ? data.blogs : [];
      renderGrid();
    } catch (err) {
      console.error("Load all blogs error:", err);
      statusEl.textContent = "Failed to load blog stories. Please refresh.";
    }
  };

  searchInput?.addEventListener("input", renderGrid);
  clearTagBtn?.addEventListener("click", () => {
    activeTag = "";
    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, "", cleanUrl);
    fetchBlogs();
  });

  await fetchBlogs();
}

/* ===== BLOG DETAIL PAGE ===== */
function renderBlogDetail(blog) {
  document.title = `${blog.title || "Blog Story"} | Bella Seven`;

  const statusEl = document.getElementById("blogDetailStatus");
  const articleEl = document.getElementById("blogDetailArticle");

  document.getElementById("blogCategory").textContent =
    blog.category || "Bella Seven Journal";
  document.getElementById("blogTitle").textContent = blog.title || "";

  const coverImg = document.getElementById("blogCoverImage");
  coverImg.src = blog.coverImage || "/images/image/no-image.png";
  coverImg.alt = blog.title || "Bella Seven Blog Cover";

  document.getElementById("blogAuthor").textContent =
    `By ${blog.author || "Bella Seven"}`;
  document.getElementById("blogDate").textContent = formatBlogDate(
    blog.publishedAt || blog.createdAt,
  );

  // Tags
  const tagsBlock = document.getElementById("blogTagsBlock");
  const tagsList = document.getElementById("blogTagsList");
  tagsList.replaceChildren();
  const tags = Array.isArray(blog.tags) ? blog.tags.filter(Boolean) : [];
  if (tags.length > 0) {
    tags.forEach((tag) => {
      const a = document.createElement("a");
      a.href = `/blogs.html?tag=${encodeURIComponent(tag)}`;
      a.textContent = tag;
      tagsList.appendChild(a);
    });
    tagsBlock.style.display = "block";
  } else {
    tagsBlock.style.display = "none";
  }

  // Share Links
  const pageUrl = encodeURIComponent(window.location.href);
  const shareTitle = encodeURIComponent(blog.title || "Bella Seven Journal");
  const shareMedia = encodeURIComponent(blog.coverImage || "");

  document.getElementById("shareFacebook").href =
    `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`;
  document.getElementById("sharePinterest").href =
    `https://pinterest.com/pin/create/button/?url=${pageUrl}&media=${shareMedia}&description=${shareTitle}`;
  document.getElementById("shareX").href =
    `https://twitter.com/intent/tweet?url=${pageUrl}&text=${shareTitle}`;

  document.getElementById("shareCopyBtn").onclick = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Blog link copied to clipboard");
    } catch {
      showToast("Copy link: " + window.location.href);
    }
  };

  // Intro & Section Main Heading
  const introWrap = document.getElementById("blogIntroBody");
  introWrap.replaceChildren();
  appendParagraphs(introWrap, blog.intro);

  const mainHeadingEl = document.getElementById("blogSectionMainHeading");
  if (blog.sectionHeading) {
    mainHeadingEl.textContent = blog.sectionHeading;
    mainHeadingEl.style.display = "block";
  } else {
    mainHeadingEl.style.display = "none";
  }

  // Story Sections
  const sectionsWrap = document.getElementById("blogSectionsContainer");
  sectionsWrap.replaceChildren();

  const sections = Array.isArray(blog.sections) ? blog.sections : [];
  sections.forEach((sec) => {
    const block = document.createElement("section");
    block.className = "blog-story-section";

    if (sec.heading) {
      const h3 = document.createElement("h3");
      h3.className = "blog-story-heading";
      h3.textContent = sec.heading;
      block.appendChild(h3);
    }

    if (sec.body) {
      appendParagraphs(block, sec.body);
    }

    if (sec.image) {
      const figure = document.createElement("div");
      figure.className = "blog-story-figure";
      const img = document.createElement("img");
      img.src = sec.image;
      img.alt = sec.heading || blog.title || "Bella Seven Jewellery";
      img.loading = "lazy";
      figure.appendChild(img);
      block.appendChild(figure);
    }

    const linkedProduct =
      sec.productId && typeof sec.productId === "object" ? sec.productId : null;
    if (linkedProduct && linkedProduct._id) {
      const ctaBox = document.createElement("div");
      ctaBox.className = "blog-story-product-cta";

      const label = document.createElement("span");
      label.className = "blog-story-cta-label";
      label.textContent = sec.ctaLabel || "Shop Now";

      const link = document.createElement("a");
      link.className = "blog-story-product-link";
      link.href = `/product-detail-page.html?id=${encodeURIComponent(linkedProduct._id)}`;
      link.textContent = linkedProduct.name || "Explore Jewellery";

      ctaBox.append(label, link);
      block.appendChild(ctaBox);
    }

    sectionsWrap.appendChild(block);
  });

  statusEl.style.display = "none";
  articleEl.style.display = "block";
}

async function initBlogDetailPage() {
  const params = new URLSearchParams(window.location.search);
  const idOrSlug = (params.get("id") || "").trim();
  const statusEl = document.getElementById("blogDetailStatus");

  if (!idOrSlug) {
    statusEl.innerHTML =
      'No blog story selected.<br/><a href="/blogs.html">Browse All Blogs →</a>';
    return;
  }

  try {
    const res = await fetch(
      `/api/blogs/single/${encodeURIComponent(idOrSlug)}`,
    );
    const data = await res.json();

    if (!res.ok || !data.success || !data.blog) {
      statusEl.innerHTML = `${data?.message || "Blog post not found."}<br/><a href="/blogs.html">Browse All Blogs →</a>`;
      return;
    }

    renderBlogDetail(data.blog);
  } catch (err) {
    console.error("Load blog detail error:", err);
    statusEl.innerHTML =
      'Failed to load blog story. Please refresh.<br/><a href="/blogs.html">Browse All Blogs →</a>';
  }
}

/* ===== INIT ===== */
function initBlogPage() {
  initSidebarAuth();
  updateStoreCounts();
  syncTopHeaderOffset();

  const offerBar = document.getElementById("homepageOfferBar");
  if (offerBar && typeof MutationObserver !== "undefined") {
    new MutationObserver(syncTopHeaderOffset).observe(offerBar, {
      attributes: true,
      attributeFilter: ["style", "class"],
    });
  }
  window.addEventListener("resize", syncTopHeaderOffset);

  const mode = document.getElementById("blogPageMain")?.dataset.pageMode;
  if (mode === "list") {
    initAllBlogsPage();
  } else {
    initBlogDetailPage();
  }
}

initBlogPage();

