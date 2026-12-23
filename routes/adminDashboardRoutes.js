console.log("🔥🔥 ADMIN DASHBOARD ROUTES LOADED 🔥🔥");

const express = require("express");
const router = express.Router();

const adminAuth = require("../middleware/adminAuth");

const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");



// ==========================================
// DASHBOARD OVERVIEW
// ==========================================

router.get("/overview", adminAuth, async (req, res) => {
  try {
    // ==========================================
    // BASIC COUNTS
    // ==========================================

    const totalOrders = await Order.countDocuments();

    const totalCustomers = await User.countDocuments();

    const totalProducts = await Product.countDocuments();


    // ==========================================
    // ORDER STATUS COUNTS
    // ==========================================

    const pendingOrders = await Order.countDocuments({
      status: {
        $in: [
          "Placed",
          "Confirmed",
          "Packed",
          "Shipped",
          "Out For Delivery",
        ],
      },
    });

    const deliveredOrders = await Order.countDocuments({
      status: "Delivered",
    });

    const cancelledOrders = await Order.countDocuments({
      status: "Cancelled",
    });

    const packedOrders = await Order.countDocuments({
      status: "Packed",
    });

    const outForDeliveryOrders = await Order.countDocuments({
      status: "Out For Delivery",
    });


    // ==========================================
    // PAYMENT COUNTS
    // ==========================================

    const paidOrders = await Order.countDocuments({
      paymentStatus: "Paid",
    });

    const codOrders = await Order.countDocuments({
      paymentMethod: "COD",
    });


    // ==========================================
    // TOTAL REVENUE
    // Cancelled orders excluded
    // ==========================================

    const revenueResult = await Order.aggregate([
      {
        $match: {
          status: { $ne: "Cancelled" },
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: "$totalAmount",
          },
        },
      },
    ]);

    const totalRevenue =
      revenueResult.length > 0
        ? revenueResult[0].total
        : 0;


    // ==========================================
    // DATE HELPERS
    // ==========================================

    const now = new Date();

    // Today
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);


    // This Week
    const startOfWeek = new Date(now);

    const day = startOfWeek.getDay();

    const diff = day === 0 ? 6 : day - 1;

    startOfWeek.setDate(
      startOfWeek.getDate() - diff
    );

    startOfWeek.setHours(0, 0, 0, 0);


    // This Month
    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    startOfMonth.setHours(0, 0, 0, 0);


    // ==========================================
    // TODAY'S ORDERS
    // ==========================================

    const todayOrders = await Order.countDocuments({
      createdAt: {
        $gte: startOfToday,
        $lte: endOfToday,
      },
    });


    // ==========================================
    // TODAY'S REVENUE
    // ==========================================

    const todayRevenueResult = await Order.aggregate([
      {
        $match: {
          createdAt: {
            $gte: startOfToday,
            $lte: endOfToday,
          },
          status: {
            $ne: "Cancelled",
          },
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: "$totalAmount",
          },
        },
      },
    ]);

    const todayRevenue =
      todayRevenueResult.length > 0
        ? todayRevenueResult[0].total
        : 0;


    // ==========================================
    // THIS WEEK
    // ==========================================

    const weekOrders = await Order.countDocuments({
      createdAt: {
        $gte: startOfWeek,
        $lte: endOfToday,
      },
    });


    const weekRevenueResult = await Order.aggregate([
      {
        $match: {
          createdAt: {
            $gte: startOfWeek,
            $lte: endOfToday,
          },
          status: {
            $ne: "Cancelled",
          },
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: "$totalAmount",
          },
        },
      },
    ]);

    const weekRevenue =
      weekRevenueResult.length > 0
        ? weekRevenueResult[0].total
        : 0;


    // ==========================================
    // THIS MONTH
    // ==========================================

    const monthOrders = await Order.countDocuments({
      createdAt: {
        $gte: startOfMonth,
        $lte: endOfToday,
      },
    });


    const monthRevenueResult = await Order.aggregate([
      {
        $match: {
          createdAt: {
            $gte: startOfMonth,
            $lte: endOfToday,
          },
          status: {
            $ne: "Cancelled",
          },
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: "$totalAmount",
          },
        },
      },
    ]);

    const monthRevenue =
      monthRevenueResult.length > 0
        ? monthRevenueResult[0].total
        : 0;


    // ==========================================
    // LOW STOCK
    // ==========================================

    const lowStockProducts = await Product.countDocuments({
      stock: {
        $lte: 5,
      },
    });


    // ==========================================
    // FINAL RESPONSE
    // ==========================================

    res.json({
      success: true,

      overview: {

        // Basic
        totalOrders,
        totalRevenue,
        totalCustomers,
        totalProducts,

        // Status
        pendingOrders,
        deliveredOrders,
        cancelledOrders,
        packedOrders,
        outForDeliveryOrders,

        // Payments
        paidOrders,
        codOrders,

        // Today
        todayOrders,
        todayRevenue,

        // Week
        weekOrders,
        weekRevenue,

        // Month
        monthOrders,
        monthRevenue,

        // Inventory
        lowStockProducts,
      },
    });

  } catch (err) {

    console.error(
      "🔥 DASHBOARD ERROR:",
      err
    );

    res.status(500).json({
      success: false,
      message: "Unable to load dashboard data",
      error: err.message,
    });
  }
});


// =====================================
// DASHBOARD - INVENTORY
// =====================================

router.get("/inventory", adminAuth, async (req, res) => {
  try {
    // Total products
    const totalProducts = await Product.countDocuments();

    // Total stock units
    const stockResult = await Product.aggregate([
      {
        $group: {
          _id: null,
          totalStockUnits: {
            $sum: { $ifNull: ["$stock", 0] }
          }
        }
      }
    ]);

    const totalStockUnits =
      stockResult.length > 0
        ? stockResult[0].totalStockUnits
        : 0;

    // In stock
    // stock > 5
    const inStockProducts = await Product.countDocuments({
      stock: { $gt: 5 }
    });

    // Low stock
    // stock 1 to 5
    const lowStockProducts = await Product.countDocuments({
      stock: {
        $gte: 1,
        $lte: 5
      }
    });

    // Out of stock
    const outOfStockProducts = await Product.countDocuments({
      stock: { $lte: 0 }
    });

    // Low stock product details
    const lowStockItems = await Product.find({
      stock: {
        $gte: 1,
        $lte: 5
      }
    })
      .select("_id name category stock price images")
      .sort({ stock: 1 });

    res.json({
      success: true,

      inventory: {
        totalProducts,
        totalStockUnits,
        inStockProducts,
        lowStockProducts,
        outOfStockProducts,
        lowStockItems
      }
    });

  } catch (err) {
    console.error(
      "🔥 INVENTORY ERROR:",
      err
    );

    res.status(500).json({
      success: false,
      message: "Unable to load inventory",
      error: err.message
    });
  }
});


// =====================================
// DASHBOARD - SALES ANALYTICS
// =====================================

router.get("/analytics", adminAuth, async (req, res) => {
  try {
    const range = req.query.range || "7";

    // =====================================
    // 7 DAYS
    // =====================================

    if (range === "7") {
      const days = 7;

      const startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      startDate.setDate(
        startDate.getDate() - (days - 1)
      );

      const endDate = new Date();
      endDate.setHours(23, 59, 59, 999);

      const sales = await Order.aggregate([
        {
          $match: {
            createdAt: {
              $gte: startDate,
              $lte: endDate,
            },

            status: {
              $ne: "Cancelled",
            },
          },
        },

        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
              day: { $dayOfMonth: "$createdAt" },
            },

            orders: {
              $sum: 1,
            },

            revenue: {
              $sum: "$totalAmount",
            },
          },
        },
      ]);

      // =====================================
      // CREATE ALL 7 DAYS
      // =====================================

      const analytics = [];

      for (let i = 0; i < days; i++) {
        const date = new Date(startDate);

        date.setDate(
          startDate.getDate() + i
        );

        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();

        const found = sales.find(
          (item) =>
            item._id.year === year &&
            item._id.month === month &&
            item._id.day === day
        );

        analytics.push({
          date: date.toISOString().split("T")[0],

          orders: found
            ? found.orders
            : 0,

          revenue: found
            ? found.revenue
            : 0,
        });
      }

      return res.json({
        success: true,
        range: "7",
        analytics,
      });
    }

    // =====================================
    // 30 DAYS
    // =====================================

    if (range === "30") {
      const days = 30;

      const startDate = new Date();
      startDate.setHours(0, 0, 0, 0);

      startDate.setDate(
        startDate.getDate() - (days - 1)
      );

      const endDate = new Date();
      endDate.setHours(23, 59, 59, 999);

      const sales = await Order.aggregate([
        {
          $match: {
            createdAt: {
              $gte: startDate,
              $lte: endDate,
            },

            status: {
              $ne: "Cancelled",
            },
          },
        },

        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
              day: { $dayOfMonth: "$createdAt" },
            },

            orders: {
              $sum: 1,
            },

            revenue: {
              $sum: "$totalAmount",
            },
          },
        },
      ]);

      // =====================================
      // CREATE ALL 30 DAYS
      // =====================================

      const analytics = [];

      for (let i = 0; i < days; i++) {
        const date = new Date(startDate);

        date.setDate(
          startDate.getDate() + i
        );

        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();

        const found = sales.find(
          (item) =>
            item._id.year === year &&
            item._id.month === month &&
            item._id.day === day
        );

        analytics.push({
          date: date.toISOString().split("T")[0],

          orders: found
            ? found.orders
            : 0,

          revenue: found
            ? found.revenue
            : 0,
        });
      }

      return res.json({
        success: true,
        range: "30",
        analytics,
      });
    }

    // =====================================
    // 12 MONTHS
    // =====================================

    if (range === "12m") {
      const months = 12;

      const startDate = new Date(
        new Date().getFullYear(),
        new Date().getMonth() - (months - 1),
        1
      );

      startDate.setHours(0, 0, 0, 0);

      const endDate = new Date();
      endDate.setHours(23, 59, 59, 999);

      const sales = await Order.aggregate([
        {
          $match: {
            createdAt: {
              $gte: startDate,
              $lte: endDate,
            },

            status: {
              $ne: "Cancelled",
            },
          },
        },

        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },

            orders: {
              $sum: 1,
            },

            revenue: {
              $sum: "$totalAmount",
            },
          },
        },
      ]);

      // =====================================
      // CREATE ALL 12 MONTHS
      // =====================================

      const analytics = [];

      for (let i = 0; i < months; i++) {
        const date = new Date(
          startDate.getFullYear(),
          startDate.getMonth() + i,
          1
        );

        const year = date.getFullYear();
        const month = date.getMonth() + 1;

        const found = sales.find(
          (item) =>
            item._id.year === year &&
            item._id.month === month
        );

        analytics.push({
          date: `${year}-${String(month).padStart(
            2,
            "0"
          )}-01`,

          orders: found
            ? found.orders
            : 0,

          revenue: found
            ? found.revenue
            : 0,
        });
      }

      return res.json({
        success: true,
        range: "12m",
        analytics,
      });
    }

    // =====================================
    // INVALID RANGE
    // =====================================

    return res.status(400).json({
      success: false,
      message: "Invalid analytics range",
    });

  } catch (err) {
    console.error(
      "🔥 ANALYTICS ERROR:",
      err
    );

    res.status(500).json({
      success: false,
      message: "Unable to load analytics",
      error: err.message,
    });
  }
});

module.exports = router;