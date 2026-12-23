// ===========================
// BELLA SEVEN - MY ORDERS
// ===========================

const ordersContainer = document.getElementById("ordersContainer");
const emptyOrders = document.getElementById("emptyOrders");

// Logged-in User
const user = JSON.parse(localStorage.getItem("user"));
const userToken = localStorage.getItem("userToken");

// Login Check
if (!user) {
  alert("Please login first!");

  window.location.href = "login.html";
}

// ===========================
// LOAD ORDERS
// ===========================

async function loadOrders() {
  try {
    const res = await fetch(`/api/orders/${user._id}`, {
      headers: {
        "Authorization": `Bearer ${userToken}`,
      },
    });

    const orders = await res.json();

    if (!orders.length) {
      document.querySelector(".orders-section").style.display = "none";

      emptyOrders.style.display = "block";

      return;
    }

    ordersContainer.innerHTML = "";

    orders.forEach((order) => {
      const firstItem = order.items?.[0] || {
        image: "../images/products/default.jpg",
        name: "Product",
        qty: 1
      };

      const statusClass = (order.status || "placed").toLowerCase().replace(/\s+/g, "-");
      const returnStatus = order.returnRequest?.status || "None";
      const hasReturn = returnStatus !== "None";
      const canReturn = order.status === "Delivered" && !hasReturn;

      const card = document.createElement("div");

      card.className = "order-card";

      card.innerHTML = `

                <img src="${firstItem.image}" alt="${firstItem.name}">

                <div class="order-info">

                    <h3>${firstItem.name}</h3>

                    <p><strong>Order ID :</strong> ${order._id}</p>

                    <p><strong>Quantity :</strong> ${firstItem.qty}</p>

                    <p><strong>Total :</strong> ₹${order.totalAmount}</p>

                    <p><strong>Date :</strong>
                    ${new Date(order.createdAt).toLocaleDateString()}
                    </p>

                    <p><strong>Order Status :</strong> <span class="status ${statusClass}">${order.status || "Placed"}</span>
                    ${hasReturn ? `<span class="return-pill return-${returnStatus.toLowerCase().replace(/\s+/g, "-")}">Return: ${returnStatus}</span>` : ""}
                    </p>

                   <div class="payment-info">

    <div class="payment-row">

        <span class="payment-label">

            Payment

        </span>

        <span class="payment-value">

            ${order.paymentMethod === "COD"
          ? "💵 Cash On Delivery"
          : "💳 Razorpay"
        }

        </span>

    </div>

    <div class="payment-row">

        <span class="payment-label">

            Status

        </span>

        <span class="payment-status ${order.paymentStatus.toLowerCase()}">

            ${order.paymentStatus === "Paid"
          ? "🟢 Paid"
          : order.paymentStatus === "Failed"
            ? "🔴 Failed"
            : "🟡 Pending"
        }

        </span>

    </div>

</div>

                </div>

                <div class="order-card-actions">
                  <button onclick="viewOrder('${order._id}')">
                    View Details
                  </button>
                  ${
                    canReturn
                      ? `<button type="button" class="return-trigger-btn" onclick="requestOrderReturn('${order._id}')">Request Return</button>`
                      : ""
                  }
                </div>

            `;

      ordersContainer.appendChild(card);
    });
  } catch (err) {
    console.log(err);

    alert("Unable to load orders.");
  }
}

// ===========================
// VIEW ORDER (FIXED)
// ===========================

function viewOrder(orderId) {
  localStorage.setItem("selectedOrder", orderId);

  // URL me ?id= pass karna zaroori hai
  window.location.href = `order-details.html?id=${orderId}`;
}

function requestOrderReturn(orderId) {
  localStorage.setItem("selectedOrder", orderId);
  window.location.href = `order-details.html?id=${encodeURIComponent(orderId)}&return=1`;
}

// ===========================

loadOrders();
