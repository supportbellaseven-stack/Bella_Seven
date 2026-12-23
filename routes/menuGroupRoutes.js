const express = require("express");
const mongoose = require("mongoose");
const MenuGroup = require("../models/MenuGroup");
const Category = require("../models/Category");
const Product = require("../models/Product");
const Banner = require("../models/Banner");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

const RESERVED_SLUGS = new Set(["home", "normal", "all", "shop", "admin"]);

let initPromise = null;

function cleanString(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function buildGroupSlug(name) {
  return cleanString(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseBool(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return fallback;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function ensureDefaultMenuGroups() {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const count = await MenuGroup.countDocuments();
        if (count === 0) {
          await MenuGroup.create({
            name: "Accessories",
            slug: "accessories",
            subtitle: "Curated statement accessories for every occasion.",
            displayOrder: 1,
            showInHeader: true,
            showOnHomepage: true,
            excludeFromShop: true,
            active: true,
          });
        }

        // Sync any legacy isAccessory categories/products that predate groupSlug
        const accGroup = await MenuGroup.findOne({ slug: "accessories" }).lean();
        if (accGroup) {
          await Promise.all([
            Category.updateMany(
              {
                isAccessory: true,
                $or: [{ groupSlug: "" }, { groupSlug: { $exists: false } }],
              },
              {
                $set: {
                  groupSlug: "accessories",
                  groupName: accGroup.name || "Accessories",
                },
              }
            ),
            Product.updateMany(
              {
                isAccessory: true,
                $or: [{ groupSlug: "" }, { groupSlug: { $exists: false } }],
              },
              { $set: { groupSlug: "accessories" } }
            ),
          ]);
        }
      } catch (err) {
        if (err?.code !== 11000) {
          console.error("MenuGroup init error:", err.message);
          initPromise = null;
        }
      }
    })();
  }
  return initPromise;
}

// PUBLIC: Get active header/collection groups with their categories
router.get("/", async (_req, res) => {
  try {
    await ensureDefaultMenuGroups();

    const [groups, groupedCats] = await Promise.all([
      MenuGroup.find({ active: true })
        .sort({ displayOrder: 1, createdAt: 1 })
        .lean(),
      Category.find({
        $or: [{ groupSlug: { $ne: "" } }, { isAccessory: true }],
      })
        .sort({ displayOrder: 1, createdAt: 1 })
        .lean(),
    ]);

    const catsByGroup = {};
    for (const cat of groupedCats) {
      const gSlug = (cat.groupSlug || (cat.isAccessory ? "accessories" : "")).toLowerCase();
      if (!gSlug) continue;
      if (!catsByGroup[gSlug]) catsByGroup[gSlug] = [];
      catsByGroup[gSlug].push({
        ...cat,
        groupSlug: gSlug,
      });
    }

    const enriched = groups.map((g) => ({
      ...g,
      categories: catsByGroup[g.slug] || [],
    }));

    return res.json({
      success: true,
      groups: enriched,
    });
  } catch (err) {
    console.error("GET MENU GROUPS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load header groups.",
    });
  }
});

// ADMIN: Get all groups (including inactive) with category & product counts
router.get("/admin/all", adminAuth, async (_req, res) => {
  try {
    await ensureDefaultMenuGroups();

    const [groups, categories, products] = await Promise.all([
      MenuGroup.find().sort({ displayOrder: 1, createdAt: 1 }).lean(),
      Category.find().select("groupSlug isAccessory").lean(),
      Product.find().select("groupSlug isAccessory").lean(),
    ]);

    const catCounts = {};
    for (const cat of categories) {
      const g = (cat.groupSlug || (cat.isAccessory ? "accessories" : "")).toLowerCase();
      if (g) catCounts[g] = (catCounts[g] || 0) + 1;
    }

    const prodCounts = {};
    for (const prod of products) {
      const g = (prod.groupSlug || (prod.isAccessory ? "accessories" : "")).toLowerCase();
      if (g) prodCounts[g] = (prodCounts[g] || 0) + 1;
    }

    const enriched = groups.map((g) => ({
      ...g,
      categoryCount: catCounts[g.slug] || 0,
      productCount: prodCounts[g.slug] || 0,
    }));

    return res.json({
      success: true,
      groups: enriched,
    });
  } catch (err) {
    console.error("ADMIN GET MENU GROUPS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to load header groups.",
    });
  }
});

// ADMIN: Create menu group
router.post("/", adminAuth, async (req, res) => {
  try {
    await ensureDefaultMenuGroups();

    const name = cleanString(req.body.name);
    const subtitle = cleanString(req.body.subtitle);
    const parsedOrder = Number(req.body.displayOrder);
    const showInHeader = parseBool(req.body.showInHeader, true);
    const showOnHomepage = parseBool(req.body.showOnHomepage, true);
    const excludeFromShop = parseBool(req.body.excludeFromShop, true);
    const active = req.body.active !== false;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Group name is required.",
      });
    }

    const slug = buildGroupSlug(name);
    if (!slug || RESERVED_SLUGS.has(slug)) {
      return res.status(400).json({
        success: false,
        message: "Please choose a different group name (reserved keyword).",
      });
    }

    const existing = await MenuGroup.findOne({
      $or: [
        { slug },
        { name: new RegExp(`^${escapeRegex(name)}$`, "i") },
      ],
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Group "${existing.name}" already exists.`,
      });
    }

    const displayOrder = Number.isFinite(parsedOrder)
      ? parsedOrder
      : (await MenuGroup.countDocuments()) + 1;

    const group = await MenuGroup.create({
      name,
      slug,
      subtitle,
      displayOrder,
      showInHeader,
      showOnHomepage,
      excludeFromShop,
      active,
    });

    return res.status(201).json({
      success: true,
      message: "Group created successfully!",
      group,
    });
  } catch (err) {
    console.error("CREATE MENU GROUP ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to create group.",
    });
  }
});

// ADMIN: Update menu group
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID.",
      });
    }

    const group = await MenuGroup.findById(id);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found.",
      });
    }

    const oldSlug = group.slug;
    const oldName = group.name;
    const nextName =
      req.body.name !== undefined ? cleanString(req.body.name) : group.name;

    if (!nextName) {
      return res.status(400).json({
        success: false,
        message: "Group name cannot be empty.",
      });
    }

    const nextSlug = buildGroupSlug(nextName);
    if (!nextSlug || RESERVED_SLUGS.has(nextSlug)) {
      return res.status(400).json({
        success: false,
        message: "Please choose a valid group name.",
      });
    }

    const duplicate = await MenuGroup.findOne({
      _id: { $ne: id },
      $or: [
        { slug: nextSlug },
        { name: new RegExp(`^${escapeRegex(nextName)}$`, "i") },
      ],
    });
    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `Another group named "${duplicate.name}" already exists.`,
      });
    }

    group.name = nextName;
    group.slug = nextSlug;

    if (req.body.subtitle !== undefined) {
      group.subtitle = cleanString(req.body.subtitle);
    }

    if (req.body.displayOrder !== undefined && req.body.displayOrder !== "") {
      const parsedOrder = Number(req.body.displayOrder);
      if (Number.isFinite(parsedOrder)) {
        group.displayOrder = parsedOrder;
      }
    }

    if (req.body.showInHeader !== undefined) {
      group.showInHeader = parseBool(req.body.showInHeader, group.showInHeader);
    }
    if (req.body.showOnHomepage !== undefined) {
      group.showOnHomepage = parseBool(req.body.showOnHomepage, group.showOnHomepage);
    }
    if (req.body.excludeFromShop !== undefined) {
      group.excludeFromShop = parseBool(
        req.body.excludeFromShop,
        group.excludeFromShop
      );
    }
    if (typeof req.body.active === "boolean") {
      group.active = req.body.active;
    }

    await group.save();

    if (oldSlug !== nextSlug || oldName !== nextName) {
      await Promise.all([
        Category.updateMany(
          { groupSlug: oldSlug },
          {
            $set: {
              groupSlug: nextSlug,
              groupName: nextName,
              isAccessory: nextSlug === "accessories",
            },
          }
        ),
        Product.updateMany(
          { groupSlug: oldSlug },
          {
            $set: {
              groupSlug: nextSlug,
              isAccessory: nextSlug === "accessories",
            },
          }
        ),
        Banner.updateMany(
          { placement: oldSlug },
          { $set: { placement: nextSlug } }
        ),
      ]);
    }

    return res.json({
      success: true,
      message: "Group updated successfully!",
      group,
    });
  } catch (err) {
    console.error("UPDATE MENU GROUP ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to update group.",
    });
  }
});

// ADMIN: Delete menu group
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID.",
      });
    }

    const group = await MenuGroup.findById(id);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found.",
      });
    }

    const [catCount, prodCount] = await Promise.all([
      Category.countDocuments({ groupSlug: group.slug }),
      Product.countDocuments({ groupSlug: group.slug }),
    ]);

    if (catCount > 0 || prodCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${group.name}" while it has ${catCount} category(ies) and ${prodCount} product(s). Move or delete them first.`,
      });
    }

    await MenuGroup.findByIdAndDelete(id);

    return res.json({
      success: true,
      message: "Group deleted successfully!",
    });
  } catch (err) {
    console.error("DELETE MENU GROUP ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to delete group.",
    });
  }
});

module.exports = router;
module.exports.ensureDefaultMenuGroups = ensureDefaultMenuGroups;

