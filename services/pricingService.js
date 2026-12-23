
const Product = require("../models/Product");
const Coupon = require("../models/Coupon");

// ========================================
// BELLA SEVEN - SECURE PRICING SERVICE
// ========================================

async function calculateOrderPricing({
  items,
  couponCode = null,
  userId = null,
  session = null,
}) {
  // BASIC VALIDATION
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Cart is empty");
  }

  let subtotal = 0;
  const verifiedItems = [];

  // GET TRUSTED PRODUCT DATA FROM DATABASE
  for (const item of items) {
    const qty = Number(item.qty);

    if (!item.productId || !Number.isInteger(qty) || qty <= 0) {
      throw new Error("Invalid cart item");
    }

    const productQuery = Product.findById(item.productId);

    if (session) {
      productQuery.session(session);
    }

    const product = await productQuery;

    if (!product) {
      throw new Error("Product not found");
    }

    // STOCK CHECK
    if (product.stock < qty) {
      throw new Error(`${product.name} is out of stock`);
    }

    // ORIGINAL PRICE FROM DATABASE
    const originalPrice = Number(product.price);

    if (!Number.isFinite(originalPrice) || originalPrice < 0) {
      throw new Error(`Invalid price for ${product.name}`);
    }

    // USE DISCOUNTED PRICE ONLY WHEN IT IS VALID
    let price = originalPrice;

    if (
      product.discountPrice !== null &&
      product.discountPrice !== undefined &&
      product.discountPrice !== ""
    ) {
      const salePrice = Number(product.discountPrice);

      if (
        !Number.isFinite(salePrice) ||
        salePrice <= 0 ||
        salePrice >= originalPrice
      ) {
        throw new Error(
          `Invalid discounted price for ${product.name}`
        );
      }

      price = salePrice;
    }

    // SUBTOTAL USES THE ACTUAL SELLING PRICE
    subtotal += price * qty;

    // RESOLVE SHADE & SHADE IMAGE FROM PRODUCT VARIANTS
    const requestedColor =
      typeof item.selectedColor === "string" ? item.selectedColor.trim() : "";
    let resolvedColor = requestedColor;
    let resolvedImage = product.images?.[0] || item.images || "";

    if (requestedColor && Array.isArray(product.colors)) {
      const matchedShade = product.colors.find(
        (c) => (c.name || "").trim().toLowerCase() === requestedColor.toLowerCase(),
      );
      if (matchedShade) {
        resolvedColor = matchedShade.name || requestedColor;
        if (matchedShade.image) {
          resolvedImage = matchedShade.image;
        }
      }
    }

    // TRUSTED ITEM DATA FOR ORDER / PAYMENT
    verifiedItems.push({
      productId: product._id.toString(),
      name: product.name,
      price,
      originalPrice,
      qty,
      image: resolvedImage,
      selectedColor: resolvedColor,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;

  // COUPON
  let discount = 0;
  let appliedCoupon = null;

  if (couponCode) {
    const normalizedCode = String(couponCode)
      .trim()
      .toUpperCase();

    const couponQuery = Coupon.findOne({
      code: normalizedCode,
      active: true,
    });

    if (session) {
      couponQuery.session(session);
    }

    const coupon = await couponQuery;

    if (!coupon) {
      throw new Error("Invalid coupon");
    }

    // EXPIRY CHECK
    if (coupon.expiry && coupon.expiry < new Date()) {
      throw new Error("Coupon expired");
    }

    // MINIMUM ORDER CHECK
    if (subtotal < coupon.minOrder) {
      throw new Error(
        `Minimum order ₹${coupon.minOrder} required`
      );
    }

    // ONE-TIME-USE CHECK
    if (
      userId &&
      coupon.usedBy.includes(String(userId))
    ) {
      throw new Error("Coupon already used");
    }

    // CALCULATE COUPON DISCOUNT
    if (coupon.type === "percent") {
      discount = (subtotal * Number(coupon.value)) / 100;
    } else {
      discount = Number(coupon.value);
    }

    // DO NOT ALLOW DISCOUNT ABOVE SUBTOTAL
    discount = Math.min(discount, subtotal);
    discount = Math.round(discount * 100) / 100;

    appliedCoupon = coupon.code;
  }

  // GST AFTER COUPON DISCOUNT
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const gstRate = 0.03;

  const gst = Math.round(discountedSubtotal * gstRate * 100) / 100;

  // GRAND TOTAL
  const totalAmount = Math.round(
    (discountedSubtotal + gst) * 100
  ) / 100;

  // RETURN VERIFIED PRICING
  return {
    items: verifiedItems,
    subtotal,
    discount,
    coupon: appliedCoupon,
    gst,
    totalAmount,
  };
}

module.exports = {
  calculateOrderPricing,
};
