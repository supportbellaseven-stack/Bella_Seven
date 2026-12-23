const express = require("express");
const mongoose = require("mongoose");
const Category = require("../models/Category");
const MenuGroup = require("../models/MenuGroup");
const Product = require("../models/Product");
const adminAuth = require("../middleware/adminAuth");
const { ensureDefaultMenuGroups } = require("./menuGroupRoutes");

const router = express.Router();

const DEFAULT_CATEGORIES = [
  {
    name: "Necklace",
    slug: "necklace",
    image: "/images/image/necklace-set.jpg",
    displayOrder: 1,
    active: true,
  },
  {
    name: "Earrings",
    slug: "earrings",
    image: "/images/image/earring.jpg",
    displayOrder: 2,
    active: true,
  },
  {
    name: "Rings",
    slug: "rings",
    image: "/images/image/Rings.jpg",
    displayOrder: 3,
    active: true,
  },
  {
    name: "Bangles",
    slug: "bangles",
    image: "/images/image/bangle.jpg",
    displayOrder: 4,
    active: true,
  },
  {
    name: "Pendants",
    slug: "pendants",
    image: "/images/image/pendants.jpg",
    displayOrder: 5,
    active: true,
  },
  {
    name: "Bracelets",
    slug: "bracelets",
    image: "/images/image/bracelets.jpg",
    displayOrder: 6,
    active: true,
  },
  {
    name: "Groom Accessories",
    slug: "groom accessories",
    image: "/images/image/groom.jpg",
    displayOrder: 7,
    active: true,
  },
];

let seedPromise = null;

function ensureDefaultCategories() {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const count = await Category.countDocuments();
        if (count === 0) {
          await Category.insertMany(DEFAULT_CATEGORIES, { ordered: false });
          console.log("Default categories seeded (7 categories)");
        }
      } catch (err) {
        // Ignore duplicate key races on startup; allow retry on transient failures
        if (err?.code !== 11000) {
          console.error("Category seed error:", err.message);
          seedPromise = null;
        }
      }
    })();
  }
  return seedPromise;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeName(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function normalizeGroupSlug(value) {
  if (typeof value !== "string") return "";
  const cleaned = value.trim().toLowerCase();
  if (!cleaned || cleaned === "normal" || cleaned === "none") return "";
  return cleaned;
}

function resolveCatGroupSlug(cat) {
  if (!cat) return "";
  const explicit = normalizeGroupSlug(cat.groupSlug);
  if (explicit) return explicit;
  return cat.isAccessory ? "accessories" : "";
}

function buildCategorySlug(name, groupSlug) {
  const base = normalizeName(name).toLowerCase();
  if (!groupSlug) return base;
  if (groupSlug === "accessories") return `accessory-${base}`;
  return `group-${groupSlug}-${base}`;
}

function parseBool(val, fallback = false) {
  if (typeof val === "boolean") return val;
  if (val === "true" || val === "1") return true;
  if (val === "false" || val === "0") return false;
  return fallback;
}

function buildProductGroupFilter(groupSlug) {
  if (!groupSlug) {
    return {
      $and: [
        { $or: [{ groupSlug: "" }, { groupSlug: { $exists: false } }] },
        { isAccessory: { $ne: true } },
      ],
    };
  }
  if (groupSlug === "accessories") {
    return {
      $or: [
        { groupSlug: "accessories" },
        {
          isAccessory: true,
          $or: [{ groupSlug: "" }, { groupSlug: { $exists: false } }],
        },
      ],
    };
  }
  return { groupSlug };
}

// PUBLIC: Get active categories (normal + dynamic groups)
router.get("/", async (req, res) => {
  try {
    await ensureDefaultMenuGroups();
    await ensureDefaultCategories();

    const [allCats, activeGroups] = await Promise.all([
      Category.find().sort({ displayOrder: 1, createdAt: 1 }).lean(),
      MenuGroup.find({ active: true })
        .sort({ displayOrder: 1, createdAt: 1 })
        .lean(),
    ]);

    const normalCategories = [];
    const catsByGroup = {};

    for (const cat of allCats) {
      const gSlug = resolveCatGroupSlug(cat);
      const normalizedCat = {
        ...cat,
        groupSlug: gSlug,
        isAccessory: gSlug === "accessories",
      };
      if (!gSlug) {
        if (cat.active !== false) {
          normalCategories.push(normalizedCat);
        }
      } else {
        if (!catsByGroup[gSlug]) catsByGroup[gSlug] = [];
        catsByGroup[gSlug].push(normalizedCat);
      }
    }

    const groups = activeGroups.map((g) => ({
      ...g,
      categories: catsByGroup[g.slug] || [],
    }));

    return res.json({
      success: true,
      categories: normalCategories,
      accessoryCategories: catsByGroup["accessories"] || [],
      groups,
    });
  } catch (err) {
    console.error("GET CATEGORIES ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load categories.",
    });
  }
});

// PUBLIC: Get single category details + its products
router.get("/detail/:slug", async (req, res) => {
  try {
    await ensureDefaultMenuGroups();
    await ensureDefaultCategories();

    const rawSlug = decodeURIComponent(req.params.slug || "")
      .trim()
      .toLowerCase();
    let requestedGroup = normalizeGroupSlug(req.query.group);
    if (!requestedGroup && req.query.acc === "1") {
      requestedGroup = "accessories";
    }

    if (!rawSlug) {
      return res.status(400).json({
        success: false,
        message: "Category is required.",
      });
    }

    let strippedName = rawSlug.replace(/^accessory-/, "");
    if (requestedGroup) {
      strippedName = strippedName.replace(
        new RegExp(`^group-${escapeRegex(requestedGroup)}-`),
        ""
      );
    }

    let categoryDoc = await Category.findOne({ slug: rawSlug }).lean();

    if (!categoryDoc && requestedGroup) {
      categoryDoc = await Category.findOne({
        name: new RegExp(`^${escapeRegex(strippedName)}$`, "i"),
        ...(requestedGroup === "accessories"
          ? { $or: [{ groupSlug: "accessories" }, { isAccessory: true }] }
          : { groupSlug: requestedGroup }),
      }).lean();
    }

    if (!categoryDoc && !requestedGroup) {
      categoryDoc = await Category.findOne({
        name: new RegExp(`^${escapeRegex(strippedName)}$`, "i"),
        groupSlug: { $in: ["", null] },
        isAccessory: { $ne: true },
      }).lean();
    }

    if (!categoryDoc) {
      categoryDoc = await Category.findOne({
        name: new RegExp(`^${escapeRegex(strippedName)}$`, "i"),
      }).lean();
    }

    const effectiveGroupSlug = categoryDoc
      ? resolveCatGroupSlug(categoryDoc)
      : requestedGroup || (rawSlug.startsWith("accessory-") ? "accessories" : "");

    const groupDoc = effectiveGroupSlug
      ? await MenuGroup.findOne({ slug: effectiveGroupSlug }).lean()
      : null;

    const category = categoryDoc
      ? {
          ...categoryDoc,
          groupSlug: effectiveGroupSlug,
          groupName: groupDoc?.name || categoryDoc.groupName || "",
          isAccessory: effectiveGroupSlug === "accessories",
        }
      : {
          name: strippedName
            .split(" ")
            .filter(Boolean)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" "),
          slug: buildCategorySlug(strippedName, effectiveGroupSlug),
          image: "/images/image/no-image.png",
          bannerImage: "",
          groupSlug: effectiveGroupSlug,
          groupName: groupDoc?.name || "",
          isAccessory: effectiveGroupSlug === "accessories",
        };

    const [products, allSidebarCats] = await Promise.all([
      Product.find({
        category: new RegExp(`^${escapeRegex(category.name)}$`, "i"),
        ...buildProductGroupFilter(effectiveGroupSlug),
      }).lean(),
      Category.find().sort({ displayOrder: 1, createdAt: 1 }).lean(),
    ]);

    const categories = allSidebarCats
      .filter((c) => {
        const g = resolveCatGroupSlug(c);
        if (effectiveGroupSlug) {
          return g === effectiveGroupSlug;
        }
        return !g && c.active !== false;
      })
      .map((c) => ({
        ...c,
        groupSlug: resolveCatGroupSlug(c),
        isAccessory: resolveCatGroupSlug(c) === "accessories",
      }));

    return res.json({
      success: true,
      category,
      group: groupDoc,
      products,
      categories,
    });
  } catch (err) {
    console.error("GET CATEGORY DETAIL ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load category details.",
    });
  }
});

// ADMIN: Get all categories (including inactive) with product counts
router.get("/admin/all", adminAuth, async (req, res) => {
  try {
    await ensureDefaultMenuGroups();
    await ensureDefaultCategories();

    const [categories, products, groups] = await Promise.all([
      Category.find().sort({ displayOrder: 1, createdAt: 1 }).lean(),
      Product.find().select("category groupSlug isAccessory").lean(),
      MenuGroup.find().lean(),
    ]);

    const groupMap = {};
    for (const g of groups) {
      groupMap[g.slug] = g.name;
    }

    const countsByKey = {};
    for (const product of products) {
      const gSlug =
        normalizeGroupSlug(product.groupSlug) ||
        (product.isAccessory ? "accessories" : "");
      const key = `${normalizeName(product.category).toLowerCase()}::${gSlug}`;
      if (key) {
        countsByKey[key] = (countsByKey[key] || 0) + 1;
      }
    }

    const enriched = categories.map((cat) => {
      const gSlug = resolveCatGroupSlug(cat);
      const catKey = `${normalizeName(cat.name).toLowerCase()}::${gSlug}`;
      return {
        ...cat,
        groupSlug: gSlug,
        groupName: gSlug ? groupMap[gSlug] || cat.groupName || gSlug : "",
        isAccessory: gSlug === "accessories",
        productCount: countsByKey[catKey] || 0,
      };
    });

    return res.json({
      success: true,
      categories: enriched,
    });
  } catch (err) {
    console.error("ADMIN GET CATEGORIES ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load categories.",
    });
  }
});

// ADMIN: Create category
router.post("/", adminAuth, async (req, res) => {
  try {
    await ensureDefaultMenuGroups();

    const cleanName = normalizeName(req.body.name);
    const cleanImage =
      typeof req.body.image === "string" ? req.body.image.trim() : "";
    const cleanBannerImage =
      typeof req.body.bannerImage === "string"
        ? req.body.bannerImage.trim()
        : "";
    const parsedOrder = Number(req.body.displayOrder);
    const active = req.body.active !== false;

    let groupSlug = normalizeGroupSlug(req.body.groupSlug);
    if (!groupSlug && parseBool(req.body.isAccessory, false)) {
      groupSlug = "accessories";
    }

    let groupName = "";
    if (groupSlug) {
      const groupDoc = await MenuGroup.findOne({ slug: groupSlug }).lean();
      if (!groupDoc) {
        return res.status(400).json({
          success: false,
          message: "Selected header group does not exist.",
        });
      }
      groupSlug = groupDoc.slug;
      groupName = groupDoc.name;
    }

    const isAccessory = groupSlug === "accessories";

    if (!cleanName) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    if (!cleanImage) {
      return res.status(400).json({
        success: false,
        message: "Category image is required.",
      });
    }

    const slug = buildCategorySlug(cleanName, groupSlug);
    const groupMatchQuery = groupSlug
      ? groupSlug === "accessories"
        ? { $or: [{ groupSlug: "accessories" }, { isAccessory: true }] }
        : { groupSlug }
      : {
          $or: [{ groupSlug: "" }, { groupSlug: { $exists: false } }],
          isAccessory: { $ne: true },
        };

    const existing = await Category.findOne({
      $or: [
        { slug },
        {
          name: new RegExp(`^${escapeRegex(cleanName)}$`, "i"),
          ...groupMatchQuery,
        },
      ],
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `${groupName || "Normal"} category "${existing.name}" already exists.`,
      });
    }

    const displayOrder = Number.isFinite(parsedOrder)
      ? parsedOrder
      : (await Category.countDocuments()) + 1;

    const category = await Category.create({
      name: cleanName,
      slug,
      image: cleanImage,
      bannerImage: cleanBannerImage,
      displayOrder,
      active,
      isAccessory,
      groupSlug,
      groupName,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully!",
      category,
    });
  } catch (err) {
    console.error("CREATE CATEGORY ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to create category.",
    });
  }
});

// ADMIN: Update category (name, image, order, active)
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    await ensureDefaultMenuGroups();

    const oldName = category.name;
    const oldGroupSlug = resolveCatGroupSlug(category);

    let nextGroupSlug = oldGroupSlug;
    if (req.body.groupSlug !== undefined) {
      nextGroupSlug = normalizeGroupSlug(req.body.groupSlug);
    } else if (req.body.isAccessory !== undefined) {
      nextGroupSlug = parseBool(req.body.isAccessory, false)
        ? "accessories"
        : "";
    }

    let nextGroupName = "";
    if (nextGroupSlug) {
      const groupDoc = await MenuGroup.findOne({ slug: nextGroupSlug }).lean();
      if (!groupDoc) {
        return res.status(400).json({
          success: false,
          message: "Selected header group does not exist.",
        });
      }
      nextGroupSlug = groupDoc.slug;
      nextGroupName = groupDoc.name;
    }

    const nextIsAccessory = nextGroupSlug === "accessories";

    const cleanName =
      req.body.name !== undefined ? normalizeName(req.body.name) : category.name;
    const cleanImage =
      req.body.image !== undefined
        ? typeof req.body.image === "string"
          ? req.body.image.trim()
          : ""
        : category.image;

    if (!cleanName) {
      return res.status(400).json({
        success: false,
        message: "Category name cannot be empty.",
      });
    }

    if (!cleanImage) {
      return res.status(400).json({
        success: false,
        message: "Category image cannot be empty.",
      });
    }

    const nextSlug = buildCategorySlug(cleanName, nextGroupSlug);
    const groupMatchQuery = nextGroupSlug
      ? nextGroupSlug === "accessories"
        ? { $or: [{ groupSlug: "accessories" }, { isAccessory: true }] }
        : { groupSlug: nextGroupSlug }
      : {
          $or: [{ groupSlug: "" }, { groupSlug: { $exists: false } }],
          isAccessory: { $ne: true },
        };

    const duplicate = await Category.findOne({
      _id: { $ne: id },
      $or: [
        { slug: nextSlug },
        {
          name: new RegExp(`^${escapeRegex(cleanName)}$`, "i"),
          ...groupMatchQuery,
        },
      ],
    });

    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `Another ${nextGroupName || "Normal"} category named "${duplicate.name}" already exists.`,
      });
    }

    category.name = cleanName;
    category.slug = nextSlug;
    category.image = cleanImage;
    category.isAccessory = nextIsAccessory;
    category.groupSlug = nextGroupSlug;
    category.groupName = nextGroupName;

    if (req.body.bannerImage !== undefined) {
      category.bannerImage =
        typeof req.body.bannerImage === "string"
          ? req.body.bannerImage.trim()
          : "";
    }

    if (req.body.displayOrder !== undefined && req.body.displayOrder !== "") {
      const parsedOrder = Number(req.body.displayOrder);
      if (Number.isFinite(parsedOrder)) {
        category.displayOrder = parsedOrder;
      }
    }

    if (typeof req.body.active === "boolean") {
      category.active = req.body.active;
    }

    await category.save();

    // Keep linked products aligned if category was renamed or moved between groups
    if (oldName !== cleanName || oldGroupSlug !== nextGroupSlug) {
      await Product.updateMany(
        {
          category: new RegExp(`^${escapeRegex(oldName)}$`, "i"),
          ...buildProductGroupFilter(oldGroupSlug),
        },
        {
          $set: {
            category: cleanName,
            groupSlug: nextGroupSlug,
            isAccessory: nextIsAccessory,
          },
        }
      );
    }

    return res.json({
      success: true,
      message: "Category updated successfully!",
      category,
    });
  } catch (err) {
    console.error("UPDATE CATEGORY ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update category.",
    });
  }
});

// ADMIN: Delete category
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    return res.json({
      success: true,
      message: "Category deleted successfully!",
    });
  } catch (err) {
    console.error("DELETE CATEGORY ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to delete category.",
    });
  }
});

module.exports = router;
module.exports.ensureDefaultCategories = ensureDefaultCategories;

