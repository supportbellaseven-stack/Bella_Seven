// =====================================
// BELLA SEVEN - ORDER HISTORY V2 (FIXED)
// =====================================

let user = null;
const userToken = localStorage.getItem("userToken");
try {
    user = JSON.parse(localStorage.getItem("user"));
} catch (e) {
    console.error("Invalid user session data:", e);
}

if (!user || !user._id) {
    window.location.href = "../pages/login.html";
}

const ordersContainer = document.getElementById("orders");

loadOrders();

async function loadOrders() {
    try {
        const res = await fetch(`/api/orders/${user._id}`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${userToken}`
            }
        });

        if (!res.ok) {
            throw new Error(`Server returned status: ${res.status}`);
        }

        const orders = await res.json();

        // 1. Filter out invalid/empty orders
        const validOrders = (orders || []).filter(order => order.items && order.items.length > 0);

        // Empty State Check
        if (validOrders.length === 0) {
            ordersContainer.innerHTML = `
                <div class="empty-orders">
                    <h2>No Orders Yet</h2>
                    <p>Looks like you haven't placed any orders yet.</p>
                    <a href="../index.html" class="shop-now-btn">Start Shopping</a>
                </div>
            `;
            return;
        }

        renderOrders(validOrders);

    } catch (err) {
        console.error("Error loading orders:", err);
        ordersContainer.innerHTML = `
            <div class="error-state">
                <p>Failed to load orders. Please try again later.</p>
            </div>
        `;
    }
}

function renderOrders(orders) {
    ordersContainer.innerHTML = "";

    // Reliable Working Placeholder URL (placehold.co)
    const DEFAULT_PLACEHOLDER = "/images/image/no-image.png"

    orders.forEach((order) => {
        const items = order.items || [];
        const firstItem = items[0];

        // Safety fallback if no item exists
        if (!firstItem) return;

        const extraItemsCount = items.length > 1 ? `+${items.length - 1} more item(s)` : '';

        // Working Image URL logic
        const imageUrl = (firstItem.image && firstItem.image.trim() !== "")
            ? firstItem.image
            : DEFAULT_PLACEHOLDER;

        const orderIdFormatted = order._id ? `BS-${order._id.slice(-6).toUpperCase()}` : 'N/A';
        const formattedDate = order.createdAt
            ? new Date(order.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            })
            : "Recent";

        const card = document.createElement("div");
        card.className = "order-card";

        card.innerHTML = `
            <div class="order-top">
                <div>
                    <h3>Order #${orderIdFormatted}</h3>
                    <p>${formattedDate}</p>
                </div>
                <span class="status-badge ${(order.status || "placed").toLowerCase()}">
                    ${order.status || "Placed"}
                </span>
            </div>

            <div class="order-product">
                <div class="product-img-wrapper">
                    <img
                        src="${imageUrl}"
                        alt="${firstItem.name || "Product"}"
                         loading="lazy"
                         decoding="async"
                        onerror="this.onerror=null; this.src='${DEFAULT_PLACEHOLDER}';"
                    >
                </div>

                <div class="product-info">
                    <h4>${firstItem.name || "Unnamed Product"} ${extraItemsCount ? `<small style="color: #D4AF37; font-size:12px;">(${extraItemsCount})</small>` : ''}</h4>
                    <p>Qty: <strong>${firstItem.qty || 1}</strong></p>
                    <p>Payment: <strong>${order.paymentMethod || "N/A"}</strong></p>
                    <p>Payment Status: <strong>${order.paymentStatus || "Pending"}</strong></p>
                </div>
            </div>

            <div class="order-middle">
                <p>
                    <strong>Total Amount</strong><br>
                    ₹${Number(order.totalAmount || 0).toLocaleString("en-IN")}
                </p>
                <p>
                    <strong>Item Price</strong><br>
                    ₹${Number(firstItem.price || 0).toLocaleString("en-IN")}
                </p>
            </div>

            <button
                class="view-details-btn"
                onclick="viewOrder('${order._id}')">
                View Details →
            </button>
        `;

        ordersContainer.appendChild(card);
    });
}

function viewOrder(orderId) {
    if (!orderId) return;
    window.location.href = `order-details.html?id=${orderId}`;
}