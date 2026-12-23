// ===========================
// BELLA SEVEN - ORDER DETAILS
// ===========================

const orderContainer = document.getElementById("orderDetails");
const params = new URLSearchParams(window.location.search);
const orderId = params.get("id");
const userToken = localStorage.getItem("userToken");

let order = null;
let orderPollingTimer = null;

const ALL_STATUSES = [
    "Placed",
    "Confirmed",
    "Packed",
    "Shipped",
    "Out For Delivery",
    "Delivered",
];

if (!orderId) {
    alert("Order not found.");
    window.location.href = "my-orders.html";
} else {
    init();
}

async function init() {
    await loadOrder();
    startOrderPolling();
}

// ===========================
// HELPERS
// ===========================

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function renderReturnSectionHTML(orderData) {
    const rr = orderData?.returnRequest;
    const rrStatus = rr?.status || "None";

    if (rrStatus !== "None") {
        const badgeClass = rrStatus.toLowerCase().replace(/\s+/g, "-");
        const requestedDate = rr?.requestedAt
            ? new Date(rr.requestedAt).toLocaleString("en-IN")
            : "";
        return `
          <div class="return-section-card">
            <div class="return-section-head">
              <div>
                <h3>Return / Exchange Request</h3>
                <p class="return-sub">Your request details and current status</p>
              </div>
              <span class="return-status-badge status-${badgeClass}">${escapeHtml(rrStatus)}</span>
            </div>
            <div class="return-info-grid">
              <div class="return-info-item">
                <span>Request Type</span>
                <strong>${escapeHtml(rr?.type || "Return")}</strong>
              </div>
              <div class="return-info-item">
                <span>Reason</span>
                <strong>${escapeHtml(rr?.reason || "—")}</strong>
              </div>
              ${requestedDate ? `
              <div class="return-info-item">
                <span>Requested On</span>
                <strong>${escapeHtml(requestedDate)}</strong>
              </div>` : ""}
            </div>
            ${rr?.details ? `<p class="return-details-note"><strong>Customer Note:</strong> ${escapeHtml(rr.details)}</p>` : ""}
            ${rr?.adminNote ? `<p class="return-admin-note"><strong>Store Update:</strong> ${escapeHtml(rr.adminNote)}</p>` : ""}
          </div>
        `;
    }

    if (orderData?.status !== "Delivered") {
        return "";
    }

    const openByDefault = params.get("return") === "1";
    return `
      <div class="return-section-card" id="returnRequestCard" style="display: ${openByDefault ? "block" : "none"};">
        <div class="return-section-head">
          <div>
            <h3>Request Return / Exchange</h3>
            <p class="return-sub">Eligible within 5 days of delivery. Keep original packaging and tags intact.</p>
          </div>
        </div>
        <form id="returnRequestForm" class="return-form" onsubmit="submitReturnRequest(event)">
          <div class="return-form-grid">
            <div class="return-field">
              <label for="returnTypeInput">Request Type</label>
              <select id="returnTypeInput" required>
                <option value="Return">Return (Refund)</option>
                <option value="Exchange">Exchange</option>
              </select>
            </div>
            <div class="return-field">
              <label for="returnReasonInput">Reason</label>
              <select id="returnReasonInput" required>
                <option value="">Select a reason</option>
                <option value="Damaged or broken item received">Damaged or broken item received</option>
                <option value="Wrong item or design received">Wrong item or design received</option>
                <option value="Size or fit issue">Size or fit issue</option>
                <option value="Quality not as expected">Quality not as expected</option>
                <option value="Missing item or accessory">Missing item or accessory</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div class="return-field">
            <label for="returnDetailsInput">Additional Details (Optional)</label>
            <textarea id="returnDetailsInput" rows="3" maxlength="1000" placeholder="Describe the issue or preferred exchange size..."></textarea>
          </div>
          <p class="return-form-error" id="returnFormError" style="display: none;"></p>
          <div class="return-form-actions">
            <button type="submit" class="primary-btn" id="submitReturnBtn">Submit Return Request</button>
            <button type="button" class="secondary-btn" onclick="toggleReturnForm(false)">Cancel</button>
          </div>
        </form>
      </div>
    `;
}

function formatDeliveryText(orderData) {
    const currentStatus = orderData.status;

    if (currentStatus === "Delivered") {
        const deliveredHistory = (orderData.statusHistory || []).find(
            (item) => item.status === "Delivered"
        );
        if (deliveredHistory?.updatedAt) {
            const deliveredDate = new Date(deliveredHistory.updatedAt);
            return `Delivered on ${deliveredDate.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
            })}`;
        }
        return "Delivered";
    }

    if (currentStatus === "Out For Delivery") return "Today";
    if (currentStatus === "Cancelled") return "Delivery cancelled";

    if (orderData.estimatedDelivery?.start && orderData.estimatedDelivery?.end) {
        const startFormatted = new Date(
            orderData.estimatedDelivery.start
        ).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
        const endFormatted = new Date(
            orderData.estimatedDelivery.end
        ).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
        return `${startFormatted} – ${endFormatted}`;
    }

    return "Calculating...";
}

// ===========================
// LOAD INITIAL ORDER
// ===========================

async function loadOrder() {
    try {
        const res = await fetch(`/api/orders/single/${orderId}`, {
            cache: "no-store",
            headers: {
                "Authorization": `Bearer ${userToken}`,
            },
        });

        if (!res.ok) throw new Error("Unable to fetch order");

        order = await res.json();

        const items = order.items || [];
        let itemsHTML = items
            .map(
                (item) => `
        <div class="item-card">
            <div class="item-image">
                <img src="${item.image || ""}" alt="${item.name || "Item"}">
            </div>
            <div class="item-info">
                <div class="item-top">
                    <div>
                        <h4>${item.name}</h4>
                        <span class="luxury-tag">Bella Seven${item.selectedColor ? ` • Shade: ${item.selectedColor}` : ""}</span>
                    </div>
                    <div class="item-price">
                        ₹${Number(item.price || 0).toLocaleString("en-IN")}
                    </div>
                </div>
                <div class="item-meta">
                    <div class="meta-box">
                        <span>Quantity</span>
                        <strong>${item.qty}</strong>
                    </div>
                    <div class="meta-box">
                        <span>Total</span>
                        <strong>₹${Number((item.price || 0) * (item.qty || 1)).toLocaleString("en-IN")}</strong>
                    </div>
                </div>
            </div>
        </div>
    `
            )
            .join("");

        const statusClass = (order.status || "").toLowerCase().replace(/\s+/g, "-");
        const completedStatuses = (order.statusHistory || []).map((s) => s.status);
        const currentStep = Math.max(0, ALL_STATUSES.indexOf(order.status));
        const progressPercent = (currentStep / (ALL_STATUSES.length - 1)) * 100;

        const estimatedDelivery = formatDeliveryText(order);
        const courierName = order.courier || "Will be assigned soon";
        const trackingNumber = order.trackingNumber || "Available after shipment";

        let timelineHTML = ALL_STATUSES.map((status) => {
            const done = completedStatuses.includes(status);
            const current = order.status === status;
            let className = done ? "completed" : current ? "current" : "upcoming";

            const history = (order.statusHistory || []).find((h) => h.status === status);

            return `
        <div class="timeline-item ${className}">
            <div class="timeline-dot">
                ${done
                    ? '<i class="fa-solid fa-check"></i>'
                    : current
                        ? '<i class="fa-solid fa-gem"></i>'
                        : '<i class="fa-regular fa-circle"></i>'
                }
            </div>
            <div class="timeline-content">
                <div class="timeline-title">${status}</div>
                <p>${history ? new Date(history.updatedAt).toLocaleString("en-IN") : "Waiting..."}</p>
                <span class="timeline-badge ${className}">
                    ${done ? "Completed" : current ? "In Progress" : "Pending"}
                </span>
            </div>
        </div>
      `;
        }).join("");

        orderContainer.innerHTML = `
      <div class="order-card">
          <div class="order-hero">
              <div class="hero-left">
                  <span class="hero-tag">Bella Seven Luxury</span>
                  <h2>Order #BS-${(order._id || "").slice(-6).toUpperCase()}</h2>
                  <p class="hero-date">
                      <i class="fa-regular fa-calendar"></i>
                      ${new Date(order.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
        })}
                  </p>
                  <p class="hero-items">
                      <i class="fa-solid fa-bag-shopping"></i>
                      ${items.length} Item(s)
                  </p>
              </div>
              <div class="hero-right">
                  <div class="payment-pill ${(order.paymentStatus || "").toLowerCase()}">
                      ${order.paymentStatus === "Paid"
                ? '<i class="fa-solid fa-circle-check"></i> Paid'
                : order.paymentStatus === "Pending"
                    ? '<i class="fa-solid fa-clock"></i> Pending'
                    : '<i class="fa-solid fa-circle-xmark"></i> Failed'
            }
                  </div>
                  <div class="status-pill ${statusClass}">${order.status}</div>
              </div>
          </div>

          <div class="journey-overview">
              <div class="progress-header">
                  <h3>Order Progress</h3>
                  <span>${Math.round(progressPercent)}%</span>
              </div>
              <div class="progress-track">
                  <div class="progress-fill" style="width:${progressPercent}%"></div>
                  ${ALL_STATUSES.map(
                (status, index) => `
                      <div class="progress-step ${index < currentStep ? "completed" : index === currentStep ? "current" : "upcoming"
                    }">
                          <div class="step-circle">
                              ${index < currentStep
                        ? '<i class="fa-solid fa-check"></i>'
                        : index === currentStep
                            ? '<i class="fa-solid fa-gem"></i>'
                            : '<i class="fa-regular fa-circle"></i>'
                    }
                          </div>
                          <span>${status}</span>
                      </div>
                  `
            ).join("")}
              </div>
              <div class="delivery-grid">
                  <div class="delivery-card">
                      <i class="fa-solid fa-box"></i>
                      <div>
                          <h4>Estimated Delivery</h4>
                          <p>${estimatedDelivery}</p>
                      </div>
                  </div>
                  <div class="delivery-card">
                      <i class="fa-solid fa-truck-fast"></i>
                      <div>
                          <h4>Courier Partner</h4>
                          <p>${courierName}</p>
                      </div>
                  </div>
                  <div class="delivery-card">
                      <i class="fa-solid fa-location-crosshairs"></i>
                      <div>
                          <h4>Tracking Number</h4>
                          <p>${trackingNumber}</p>
                      </div>
                  </div>
              </div>
          </div>

          <div class="order-journey">
              <button type="button" class="journey-toggle" id="journeyToggle" aria-expanded="false" onclick="toggleJourneyHistory()">
                  <span class="journey-toggle-left">
                      <span class="journey-icon"><i class="fa-solid fa-route"></i></span>
                      <span class="journey-title-content">
                          <strong>Journey History</strong>
                          <small>${order.statusHistory?.length || 1} Updates</small>
                      </span>
                  </span>
                  <span class="journey-toggle-right">
                      <span class="journey-view-text">View Journey</span>
                      <i class="fa-solid fa-chevron-down journey-arrow" id="journeyArrow"></i>
                  </span>
              </button>
              <div id="timelineContainer" class="timeline-container collapsed">${timelineHTML}</div>
          </div>

          <div class="order-items">
              <h3>Ordered Items</h3>
              ${itemsHTML}
          </div>

          <div class="summary">
              <div class="summary-box"><h4>Subtotal</h4><p>₹${order.subtotal || 0}</p></div>
              <div class="summary-box"><h4>Discount</h4><p>₹${order.discount || 0}</p></div>
              <div class="summary-box"><h4>GST</h4><p>₹${order.gst || 0}</p></div>
              <div class="summary-box"><h4>Total Paid</h4><p>₹${order.totalAmount || 0}</p></div>
          </div>

          <div class="address">
              <h3>Shipping Address</h3>
              <p>${typeof order.address === "object" ? Object.values(order.address).filter(Boolean).join(", ") : (order.address || "N/A")}</p>
          </div>

          <div class="address">
              <h3>Coupon Applied</h3>
              <p>${order.coupon || "No Coupon Applied"}</p>
          </div>

          <div class="address">
              <h3>Order Date</h3>
              <p>${new Date(order.createdAt).toLocaleString("en-IN")}</p>
          </div>

          <div class="address">
              <h3>Payment Details</h3>
              <p><strong>Method :</strong> ${order.paymentMethod === "COD" ? "💵 Cash On Delivery" : "💳 Online Payment"}</p>
              <p><strong>Status :</strong> ${order.paymentStatus === "Paid" ? "🟢 Paid" : order.paymentStatus === "Failed" ? "🔴 Failed" : "🟡 Pending"}</p>
          </div>

          <div id="returnSectionContainer">${renderReturnSectionHTML(order)}</div>

          <div class="actions">
              <button class="primary-btn" onclick="window.location.href='my-orders.html'">Back To Orders</button>
              <button class="secondary-btn" onclick="downloadInvoice()">📄 Download Invoice</button>
              ${
                order.status === "Delivered" && (!order.returnRequest || order.returnRequest.status === "None")
                  ? `<button type="button" class="return-action-btn" id="openReturnFormBtn" onclick="toggleReturnForm(true)">Request Return / Exchange</button>`
                  : ""
              }
              <button class="secondary-btn" onclick="window.location.href='../index.html'">Continue Shopping</button>
          </div>
      </div>
    `;
    } catch (err) {
        console.error(err);
        alert("Unable to load order details.");
    }
}

// =====================================
// LIVE STATUS POLLING & DOM UPDATE
// =====================================

function startOrderPolling() {
    if (orderPollingTimer) clearInterval(orderPollingTimer);

    orderPollingTimer = setInterval(async () => {
        if (document.hidden || !order) return;

        try {
            const res = await fetch(`/api/orders/single/${orderId}`, {
                cache: "no-store",
                headers: {
                    "Authorization": `Bearer ${userToken}`,
                },
            });
            if (!res.ok) return;

            const latestOrder = await res.json();

            // Reliable object comparison
            const isUnchanged =
                latestOrder.status === order.status &&
                JSON.stringify(latestOrder.statusHistory || []) === JSON.stringify(order.statusHistory || []) &&
                JSON.stringify(latestOrder.estimatedDelivery || {}) === JSON.stringify(order.estimatedDelivery || {}) &&
                JSON.stringify(latestOrder.returnRequest || {}) === JSON.stringify(order.returnRequest || {}) &&
                latestOrder.courier === order.courier &&
                latestOrder.trackingNumber === order.trackingNumber;

            if (isUnchanged) return;

            updateOrderStatusUI(latestOrder);
            order = latestOrder;
        } catch (err) {
            console.error("Silent order check failed:", err);
        }
    }, 10000);
}

function updateOrderStatusUI(latestOrder) {
    if (!latestOrder) return;

    const currentStep = Math.max(0, ALL_STATUSES.indexOf(latestOrder.status));
    const progressPercent = (currentStep / (ALL_STATUSES.length - 1)) * 100;

    // 1. Status Pill
    const statusPill = document.querySelector(".status-pill");
    if (statusPill) {
        statusPill.className = `status-pill ${latestOrder.status.toLowerCase().replace(/\s+/g, "-")}`;
        statusPill.textContent = latestOrder.status;
    }

    // 2. Progress Percentage & Fill
    const progressHeader = document.querySelector(".progress-header span");
    if (progressHeader) progressHeader.textContent = `${Math.round(progressPercent)}%`;

    const progressFill = document.querySelector(".progress-fill");
    if (progressFill) progressFill.style.width = `${progressPercent}%`;

    // 3. Progress Steps
    document.querySelectorAll(".progress-step").forEach((step, index) => {
        const circle = step.querySelector(".step-circle");
        step.classList.remove("completed", "current", "upcoming");

        if (index < currentStep) {
            step.classList.add("completed");
            if (circle) circle.innerHTML = '<i class="fa-solid fa-check"></i>';
        } else if (index === currentStep) {
            step.classList.add("current");
            if (circle) circle.innerHTML = '<i class="fa-solid fa-gem"></i>';
        } else {
            step.classList.add("upcoming");
            if (circle) circle.innerHTML = '<i class="fa-regular fa-circle"></i>';
        }
    });

    // 4. Delivery Information
    const deliveryCards = document.querySelectorAll(".delivery-card p");
    if (deliveryCards.length >= 3) {
        deliveryCards[0].textContent = formatDeliveryText(latestOrder);
        deliveryCards[1].textContent = latestOrder.courier || "Will be assigned soon";
        deliveryCards[2].textContent = latestOrder.trackingNumber || "Available after shipment";
    }

    // 5. Timeline Updates
    const timelineContainer = document.getElementById("timelineContainer");
    if (timelineContainer) {
        const completedStatuses = (latestOrder.statusHistory || []).map((i) => i.status);
        const timelineItems = timelineContainer.querySelectorAll(".timeline-item");

        timelineItems.forEach((item, index) => {
            const status = ALL_STATUSES[index];
            const history = (latestOrder.statusHistory || []).find((h) => h.status === status);
            const done = completedStatuses.includes(status);
            const current = latestOrder.status === status;
            const className = done ? "completed" : current ? "current" : "upcoming";

            item.className = `timeline-item ${className}`;
            const dateEl = item.querySelector("p");
            if (dateEl) {
                dateEl.textContent = history ? new Date(history.updatedAt).toLocaleString("en-IN") : "Waiting...";
            }
            const badge = item.querySelector(".timeline-badge");
            if (badge) {
                badge.className = `timeline-badge ${className}`;
                badge.textContent = done ? "Completed" : current ? "In Progress" : "Pending";
            }
            const dot = item.querySelector(".timeline-dot");
            if (dot) {
                dot.innerHTML = done
                    ? '<i class="fa-solid fa-check"></i>'
                    : current
                        ? '<i class="fa-solid fa-gem"></i>'
                        : '<i class="fa-regular fa-circle"></i>';
            }
        });
    }

    // 6. Return Request section & action button
    const returnContainer = document.getElementById("returnSectionContainer");
    const hasOpenForm = Boolean(document.getElementById("returnRequestForm"));
    const sameReturnState =
        JSON.stringify(latestOrder.returnRequest || {}) === JSON.stringify(order?.returnRequest || {}) &&
        latestOrder.status === order?.status;
    if (returnContainer && (!sameReturnState || !hasOpenForm)) {
        returnContainer.innerHTML = renderReturnSectionHTML(latestOrder);
    }

    const actionsEl = document.querySelector(".actions");
    if (actionsEl) {
        const existingBtn = document.getElementById("openReturnFormBtn");
        const canRequestReturn =
            latestOrder.status === "Delivered" &&
            (!latestOrder.returnRequest || latestOrder.returnRequest.status === "None");
        if (canRequestReturn && !existingBtn) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "return-action-btn";
            btn.id = "openReturnFormBtn";
            btn.textContent = "Request Return / Exchange";
            btn.onclick = () => toggleReturnForm(true);
            actionsEl.insertBefore(btn, actionsEl.lastElementChild);
        } else if (!canRequestReturn && existingBtn) {
            existingBtn.remove();
        }
    }
}

function toggleReturnForm(forceOpen) {
    const card = document.getElementById("returnRequestCard");
    if (!card) return;
    const show = typeof forceOpen === "boolean" ? forceOpen : card.style.display === "none";
    card.style.display = show ? "block" : "none";
    if (show) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
    }
}

async function submitReturnRequest(e) {
    e.preventDefault();
    if (!order || order.status !== "Delivered") return;

    const type = document.getElementById("returnTypeInput")?.value || "Return";
    const reason = document.getElementById("returnReasonInput")?.value.trim() || "";
    const details = document.getElementById("returnDetailsInput")?.value.trim() || "";
    const errorEl = document.getElementById("returnFormError");
    const submitBtn = document.getElementById("submitReturnBtn");

    if (errorEl) {
        errorEl.style.display = "none";
        errorEl.textContent = "";
    }

    if (!reason) {
        if (errorEl) {
            errorEl.textContent = "Please select a reason for your return.";
            errorEl.style.display = "block";
        }
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
    }

    try {
        const res = await fetch(`/api/orders/${encodeURIComponent(order._id)}/return-request`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${userToken}`,
            },
            body: JSON.stringify({ type, reason, details }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
            throw new Error(data.message || "Unable to submit return request.");
        }

        order = data.order;
        updateOrderStatusUI(order);
        const returnContainer = document.getElementById("returnSectionContainer");
        if (returnContainer) {
            returnContainer.innerHTML = renderReturnSectionHTML(order);
        }
        document.getElementById("openReturnFormBtn")?.remove();
    } catch (err) {
        console.error("Submit return error:", err);
        if (errorEl) {
            errorEl.textContent = err.message || "Could not submit return request.";
            errorEl.style.display = "block";
        }
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Submit Return Request";
        }
    }
}

// ===========================
// JOURNEY HISTORY TOGGLE
// ===========================

function toggleJourneyHistory() {
    const timeline = document.getElementById("timelineContainer");
    const button = document.getElementById("journeyToggle");
    const arrow = document.getElementById("journeyArrow");
    const viewText = button?.querySelector(".journey-view-text");

    if (!timeline || !button || !arrow) return;

    const isCollapsed = timeline.classList.contains("collapsed");
    timeline.classList.toggle("collapsed");
    button.setAttribute("aria-expanded", String(isCollapsed));
    arrow.classList.toggle("open", isCollapsed);

    if (viewText) {
        viewText.textContent = isCollapsed ? "Hide Journey" : "View Journey";
    }
}

// ===========================
// INVOICE HANDLER
// ===========================

async function downloadInvoice() {
    if (typeof generateInvoiceV3 === "function") {
        await generateInvoiceV3(order);
    } else {
        alert("Invoice generator service is currently unavailable.");
    }
}