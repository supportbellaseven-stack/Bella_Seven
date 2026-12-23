// // ===========================
// // BELLA SEVEN - ORDER DETAILS
// // ===========================

// const orderContainer = document.getElementById("orderDetails");

// // Selected Order ID
// const params = new URLSearchParams(window.location.search);
// const orderId = params.get("id");

// // Global Order
// let order = null;

// if (!orderId) {
//     alert("Order not found.");
//     window.location.href = "my-orders.html";
// } else {
//     loadOrder();
// }

// // ===========================
// // LOAD ORDER
// // ===========================

// async function loadOrder({ silent = false } = {}) {
//     try {
//         const res = await fetch(`/api/orders/single/${orderId}`, {
//             cache: "no-store",
//         });

//         if (!res.ok) {
//             throw new Error("Unable to fetch order");
//         }

//         const latestOrder = await res.json();




//         // =====================================
//         // SILENT POLLING CHECK
//         // =====================================

//         if (silent && order) {

//             const statusChanged =
//                 latestOrder.status !== order.status;

//             const historyChanged =
//                 JSON.stringify(latestOrder.statusHistory || []) !==
//                 JSON.stringify(order.statusHistory || []);

//             const deliveryChanged =
//                 latestOrder.estimatedDelivery !==
//                 order.estimatedDelivery;

//             const courierChanged =
//                 latestOrder.courier !==
//                 order.courier;

//             const trackingChanged =
//                 latestOrder.trackingNumber !==
//                 order.trackingNumber;


//             // Same data → don't render anything
//             if (
//                 !statusChanged &&
//                 !historyChanged &&
//                 !deliveryChanged &&
//                 !courierChanged &&
//                 !trackingChanged
//             ) {
//                 return;
//             }
//         }


//         // Save latest order
//         order = latestOrder;


//         // const item = order.items[0];

//         let itemsHTML = "";

//         order.items.forEach((item) => {

//             itemsHTML += `

//                 <div class="item-card">

//                     <div class="item-image">

//                        <img src="${item.image}" alt="${item.name}">

//                     </div>

//                     <div class="item-info">

//                         <div class="item-top">

//                             <div>

//                               <h4>${item.name}</h4>

//                                 <span class="luxury-tag">
//                                   Bella Seven 
//                                 </span>

//                             </div>

//                             <div class="item-price">

//                               ₹${Number(item.price).toLocaleString("en-IN")}

//                             </div>

//                         </div>

//                         <div class="item-meta">

//                             <div class="meta-box">

//                               <span>Quantity</span>

//                               <strong>${item.qty}</strong>

//                             </div>

//                             <div class="meta-box">

//                               <span>Total</span>

//                                 <strong>
//                                   ₹${Number(item.price * item.qty).toLocaleString("en-IN")}
//                                 </strong>

//                             </div>

//                         </div>

//                     </div>

//                 </div>

//             `;

//         });


//         const statusClass = order.status
//             .toLowerCase()
//             .replace(/\s+/g, "-");

//         const allStatuses = [
//             "Placed",
//             "Confirmed",
//             "Packed",
//             "Shipped",
//             "Out For Delivery",
//             "Delivered",
//         ];

//         const completedStatuses = (order.statusHistory || []).map((s) => s.status);

//         const currentStep = Math.max(
//             0,
//             allStatuses.indexOf(order.status)
//         );

//         const progressPercent =
//             (currentStep / (allStatuses.length - 1)) * 100;

//         // =====================================
//         // STATUS-BASED ESTIMATED DELIVERY
//         // =====================================

//         let estimatedDelivery = "Calculating...";

//         const currentStatus = order.status;

//         // Delivered
//         if (currentStatus === "Delivered") {

//             const deliveredHistory =
//                 (order.statusHistory || []).find(
//                     (item) => item.status === "Delivered"
//                 );

//             if (deliveredHistory?.updatedAt) {

//                 const deliveredDate =
//                     new Date(
//                         deliveredHistory.updatedAt
//                     );

//                 estimatedDelivery =
//                     `Delivered on ${deliveredDate.toLocaleDateString(
//                         "en-IN",
//                         {
//                             day: "numeric",
//                             month: "short",
//                             year: "numeric",
//                         }
//                     )}`;

//             } else {

//                 estimatedDelivery = "Delivered";
//             }
//         }


//         // Out For Delivery
//         else if (currentStatus === "Out For Delivery") {

//             estimatedDelivery = "Today";

//         }


//         // Cancelled
//         else if (currentStatus === "Cancelled") {

//             estimatedDelivery = "Delivery cancelled";

//         }


//         // Normal active orders
//         else if (
//             order.estimatedDelivery?.start &&
//             order.estimatedDelivery?.end
//         ) {

//             const startDate =
//                 new Date(order.estimatedDelivery.start);

//             const endDate =
//                 new Date(order.estimatedDelivery.end);

//             const startFormatted =
//                 startDate.toLocaleDateString(
//                     "en-IN",
//                     {
//                         day: "numeric",
//                         month: "short",
//                         year: "numeric",
//                     }
//                 );

//             const endFormatted =
//                 endDate.toLocaleDateString(
//                     "en-IN",
//                     {
//                         day: "numeric",
//                         month: "short",
//                         year: "numeric",
//                     }
//                 );

//             estimatedDelivery =
//                 `${startFormatted} – ${endFormatted}`;
//         }

//         const courierName =
//             order.courier || "Will be assigned soon";

//         const trackingNumber =
//             order.trackingNumber || "Available after shipment";

//         let timelineHTML = "";

//         allStatuses.forEach((status) => {
//             const done = completedStatuses.includes(status);

//             const current = order.status === status;

//             let className = "upcoming";

//             if (done) className = "completed";

//             if (current) className = "current";

//             const history = (order.statusHistory || []).find(
//                 (h) => h.status === status,
//             );

//             timelineHTML += `

//                     <div class="timeline-item ${className}">

//                         <div class="timeline-dot">

//                            ${done
//                     ? `<i class="fa-solid fa-check"></i>`
//                     : current
//                         ? `<i class="fa-solid fa-gem"></i>`
//                         : `<i class="fa-regular fa-circle"></i>`
//                 }

//                         </div>

//                         <div class="timeline-content">

//                             <div class="timeline-title">

//                              ${status}

//                             </div>

//                             <p>

//                               ${history ? new Date(history.updatedAt).toLocaleString() : "Waiting..."}

//                             </p>

//                             <span class="timeline-badge ${className}">
//                                ${done
//                     ? "Completed"
//                     : current
//                         ? "In Progress"
//                         : "Pending"
//                 }
//                             </span>

//                         </div>

//                     </div>

//                 `;
//         });

//         orderContainer.innerHTML = `

//             <div class="order-card">

//                 <div class="order-hero">

//                     <div class="hero-left">

//                         <span class="hero-tag">
//                           Bella Seven Luxury
//                         </span>

//                         <h2>
//                            Order #BS-${order._id.slice(-6).toUpperCase()}
//                         </h2>

//                         <p class="hero-date">

//                           <i class="fa-regular fa-calendar"></i>

//                             ${new Date(order.createdAt).toLocaleDateString("en-IN", {
//             day: "numeric",
//             month: "long",
//             year: "numeric",
//         })}

//                         </p>

//                         <p class="hero-items">

//                            <i class="fa-solid fa-bag-shopping"></i>

//                            ${order.items.length} Item(s)

//                         </p>

//                     </div>

//                     <div class="hero-right">

//                         <div class="payment-pill ${order.paymentStatus.toLowerCase()}">

//                             ${order.paymentStatus === "Paid"
//                 ? `<i class="fa-solid fa-circle-check"></i> Paid`
//                 : order.paymentStatus === "Pending"
//                     ? `<i class="fa-solid fa-clock"></i> Pending`
//                     : `<i class="fa-solid fa-circle-xmark"></i> Failed`
//             }

//                         </div>

//                         <div class="status-pill ${statusClass}">

//                              ${order.status}

//                         </div>

//                     </div>

//                 </div>

//                     <div class="journey-overview">

//                         <div class="progress-header">

//                            <h3>Order Progress</h3>

//                             <span>

//                                  ${Math.round(progressPercent)}%

//                             </span>

//                         </div>

//                         <div class="progress-track">

//                             <div
//                                 class="progress-fill"
//                                 style="width:${progressPercent}%"
//                             ></div>

//                             ${allStatuses.map((status, index) => `

//                                 <div class="progress-step
//                                     ${index < currentStep
//                     ? "completed"
//                     : index === currentStep
//                         ? "current"
//                         : "upcoming"
//                 }">

//                                     <div class="step-circle">

//                                         ${index < currentStep
//                     ? '<i class="fa-solid fa-check"></i>'
//                     : index === currentStep
//                         ? '<i class="fa-solid fa-gem"></i>'
//                         : '<i class="fa-regular fa-circle"></i>'
//                 }

//                                     </div>

//                                     <span>

//                                       ${status}

//                                     </span>

//                                 </div>

//                             `).join("")}

//                         </div>

//                         <div class="delivery-grid">

//     <div class="delivery-card">

//         <i class="fa-solid fa-box"></i>

//         <div>

//             <h4>

//                 Estimated Delivery

//             </h4>

//             <p>

//                 ${estimatedDelivery}

//             </p>

//         </div>

//     </div>

//     <div class="delivery-card">

//         <i class="fa-solid fa-truck-fast"></i>

//         <div>

//             <h4>

//                 Courier Partner

//             </h4>

//             <p>

//                 ${courierName}

//             </p>

//         </div>

//     </div>

//     <div class="delivery-card">

//         <i class="fa-solid fa-location-crosshairs"></i>

//         <div>

//             <h4>

//                 Tracking Number

//             </h4>

//             <p>

//                 ${trackingNumber}

//             </p>

//         </div>

//     </div>

// </div>

//                     </div>


//                 <!-- ===========================
//                       JOURNEY HISTORY
//                     =========================== -->

//             <div class="order-journey">

//                 <button
//                          type="button"
//                          class="journey-toggle"
//                          id="journeyToggle"
//                          aria-expanded="false"
//                          aria-controls="timelineContainer"
//                           onclick="toggleJourneyHistory()"
//                 >

//                     <span class="journey-toggle-left">

//                         <span class="journey-icon">
//                             <i class="fa-solid fa-route"></i>
//                         </span>

//                         <span class="journey-title-content">

//                             <strong>Journey History</strong>

//                             <small>
//                                 ${order.statusHistory?.length || 1} Updates
//                             </small>

//                         </span>

//                     </span>

//                     <span class="journey-toggle-right">

//                         <span class="journey-view-text">
//                               View Journey
//                         </span>

//                         <i
//                            class="fa-solid fa-chevron-down journey-arrow"
//                            id="journeyArrow"
//                         ></i>

//                     </span>

//                 </button>


//                 <div
//                    id="timelineContainer"
//                      class="timeline-container collapsed"
//                 ></div>

//             </div>

       

//                      <!-- ORDER ITEMS -->

//             <div class="order-items">

//                  <h3>Ordered Items</h3>

//                     ${itemsHTML}

//             </div>

//             <!-- SUMMARY -->

//             <div class="summary">

//                 <div class="summary-box">

//                     <h4>Subtotal</h4>

//                     <p>₹${order.subtotal}</p>

//                 </div>

//                 <div class="summary-box">

//                     <h4>Discount</h4>

//                     <p>₹${order.discount}</p>

//                 </div>

//                 <div class="summary-box">

//                     <h4>GST</h4>

//                     <p>₹${order.gst}</p>

//                 </div>

//                 <div class="summary-box">

//                     <h4>Total Paid</h4>

//                     <p>₹${order.totalAmount}</p>

//                 </div>

//             </div>

//             <!-- ADDRESS -->

//             <div class="address">

//                 <h3>Shipping Address</h3>

//                 <p>${order.address}</p>

//             </div>

//             <!-- COUPON -->

//             <div class="address">

//                 <h3>Coupon Applied</h3>

//                 <p>${order.coupon || "No Coupon Applied"}</p>

//             </div>

//             <!-- DATE -->

//             <div class="address">

//                 <h3>Order Date</h3>

//                 <p>${new Date(order.createdAt).toLocaleString()}</p>

//             </div>

//             <!-- PAYMENT -->

//          <div class="address">

//           <h3>Payment Details</h3>

//           <p>

//            <strong>Method :</strong>

//            ${order.paymentMethod === "COD"
//                 ? "💵 Cash On Delivery"
//                 : "💳 Online Payment"
//             }

//           </p>

//           <p>

//            <strong>Status :</strong>

//            ${order.paymentStatus === "Paid"
//                 ? "🟢 Paid"
//                 : order.paymentStatus === "Failed"
//                     ? "🔴 Failed"
//                     : "🟡 Pending"
//             }

//           </p>

//         </div>

//             <!-- BUTTONS -->

//             <div class="actions">

//                 <button
//                    class="primary-btn"
//                    onclick="window.location.href='my-orders.html'">

//                    Back To Orders

//                 </button>

//                 <button
//                    class="secondary-btn"
//                    onclick="downloadInvoice()">

//                   📄 Download Invoice

//                 </button>

//                 <button
//                    class="secondary-btn"
//                    onclick="window.location.href='../index.html'">

//                    Continue Shopping

//                 </button>

//             </div>

        

        

//       `;

//         document.getElementById("timelineContainer").innerHTML = timelineHTML;

//     } catch (err) {
//         console.log(err);

//         alert("Unable to load order details.");
//     }
// }

// // ===========================

// // loadOrder();

// // =====================================
// // BELLA SEVEN - SMART STATUS UI UPDATE
// // =====================================

// function updateOrderStatusUI(latestOrder) {

//     if (!latestOrder) return;

//     const allStatuses = [
//         "Placed",
//         "Confirmed",
//         "Packed",
//         "Shipped",
//         "Out For Delivery",
//         "Delivered",
//     ];

//     const currentStep = Math.max(
//         0,
//         allStatuses.indexOf(latestOrder.status)
//     );

//     const progressPercent =
//         (currentStep / (allStatuses.length - 1)) * 100;


//     // =====================================
//     // 1. UPDATE HERO STATUS PILL
//     // =====================================

//     const statusPill =
//         document.querySelector(".status-pill");

//     if (statusPill) {

//         statusPill.className =
//             `status-pill ${latestOrder.status
//                 .toLowerCase()
//                 .replace(/\s+/g, "-")}`;

//         statusPill.textContent =
//             latestOrder.status;
//     }


//     // =====================================
//     // 2. UPDATE PROGRESS PERCENTAGE
//     // =====================================

//     const progressHeader =
//         document.querySelector(".progress-header span");

//     if (progressHeader) {

//         progressHeader.textContent =
//             `${Math.round(progressPercent)}%`;
//     }


//     // =====================================
//     // 3. UPDATE PROGRESS FILL
//     // =====================================

//     const progressFill =
//         document.querySelector(".progress-fill");

//     if (progressFill) {

//         progressFill.style.width =
//             `${progressPercent}%`;
//     }


//     // =====================================
//     // 4. UPDATE PROGRESS STEPS
//     // =====================================

//     const progressSteps =
//         document.querySelectorAll(".progress-step");

//     progressSteps.forEach((step, index) => {

//         const circle =
//             step.querySelector(".step-circle");

//         // Remove previous state classes
//         step.classList.remove(
//             "completed",
//             "current",
//             "upcoming"
//         );


//         // Determine current state
//         if (index < currentStep) {

//             step.classList.add("completed");

//             if (circle) {

//                 circle.innerHTML =
//                     '<i class="fa-solid fa-check"></i>';
//             }

//         } else if (index === currentStep) {

//             step.classList.add("current");

//             if (circle) {

//                 circle.innerHTML =
//                     '<i class="fa-solid fa-gem"></i>';
//             }

//         } else {

//             step.classList.add("upcoming");

//             if (circle) {

//                 circle.innerHTML =
//                     '<i class="fa-regular fa-circle"></i>';
//             }
//         }
//     });


//     // =====================================
//     // 5. UPDATE JOURNEY HISTORY
//     // =====================================

//     const completedStatuses =
//         (latestOrder.statusHistory || [])
//             .map(item => item.status);


//     const timelineContainer =
//         document.getElementById(
//             "timelineContainer"
//         );


//     if (timelineContainer) {

//         const timelineItems =
//             timelineContainer.querySelectorAll(
//                 ".timeline-item"
//             );


//         timelineItems.forEach((item, index) => {

//             const status =
//                 allStatuses[index];

//             const history =
//                 (latestOrder.statusHistory || [])
//                     .find(
//                         item =>
//                             item.status === status
//                     );

//             const done =
//                 completedStatuses.includes(status);

//             const current =
//                 latestOrder.status === status;


//             let className = "upcoming";

//             if (done) {
//                 className = "completed";
//             }

//             if (current) {
//                 className = "current";
//             }


//             // Update state class
//             item.classList.remove(
//                 "completed",
//                 "current",
//                 "upcoming"
//             );

//             item.classList.add(className);


//             // Update title
//             const title =
//                 item.querySelector(
//                     ".timeline-title"
//                 );

//             if (title) {
//                 title.textContent = status;
//             }


//             // Update date
//             const date =
//                 item.querySelector(
//                     "p"
//                 );

//             if (date) {

//                 date.textContent =
//                     history
//                         ? new Date(
//                             history.updatedAt
//                         ).toLocaleString("en-IN")
//                         : "Waiting...";
//             }


//             // Update badge
//             const badge =
//                 item.querySelector(
//                     ".timeline-badge"
//                 );

//             if (badge) {

//                 badge.className =
//                     `timeline-badge ${className}`;

//                 badge.textContent =
//                     done
//                         ? "Completed"
//                         : current
//                             ? "In Progress"
//                             : "Pending";
//             }


//             // Update timeline icon
//             const dot =
//                 item.querySelector(
//                     ".timeline-dot"
//                 );

//             if (dot) {

//                 if (done) {

//                     dot.innerHTML =
//                         '<i class="fa-solid fa-check"></i>';

//                 } else if (current) {

//                     dot.innerHTML =
//                         '<i class="fa-solid fa-gem"></i>';

//                 } else {

//                     dot.innerHTML =
//                         '<i class="fa-regular fa-circle"></i>';
//                 }
//             }
//         });
//     }


//     // =====================================
//     // 6. UPDATE DELIVERY INFORMATION
//     // =====================================

//     const deliveryCards =
//         document.querySelectorAll(
//             ".delivery-card"
//         );


//     if (deliveryCards.length >= 3) {

//         // =====================================
//         // ESTIMATED DELIVERY — LIVE STATUS
//         // =====================================

//         const deliveryText =
//             deliveryCards[0]
//                 .querySelector("p");

//         if (deliveryText) {

//             let deliveryDisplay =
//                 "Calculating...";

//             const currentStatus =
//                 latestOrder.status;


//             // ==============================
//             // DELIVERED
//             // ==============================

//             if (currentStatus === "Delivered") {

//                 const deliveredHistory =
//                     (latestOrder.statusHistory || []).find(
//                         (item) =>
//                             item.status === "Delivered"
//                     );

//                 if (deliveredHistory?.updatedAt) {

//                     const deliveredDate =
//                         new Date(
//                             deliveredHistory.updatedAt
//                         );

//                     deliveryDisplay =
//                         `Delivered on ${deliveredDate.toLocaleDateString(
//                             "en-IN",
//                             {
//                                 day: "numeric",
//                                 month: "short",
//                                 year: "numeric",
//                             }
//                         )}`;

//                 } else {

//                     deliveryDisplay =
//                         "Delivered";
//                 }
//             }


//             // ==============================
//             // OUT FOR DELIVERY
//             // ==============================

//             else if (
//                 currentStatus === "Out For Delivery"
//             ) {

//                 deliveryDisplay = "Today";
//             }


//             // ==============================
//             // CANCELLED
//             // ==============================

//             else if (
//                 currentStatus === "Cancelled"
//             ) {

//                 deliveryDisplay =
//                     "Delivery cancelled";
//             }


//             // ==============================
//             // NORMAL DELIVERY WINDOW
//             // ==============================

//             else if (
//                 latestOrder.estimatedDelivery?.start &&
//                 latestOrder.estimatedDelivery?.end
//             ) {

//                 const startDate =
//                     new Date(
//                         latestOrder
//                             .estimatedDelivery
//                             .start
//                     );

//                 const endDate =
//                     new Date(
//                         latestOrder
//                             .estimatedDelivery
//                             .end
//                     );


//                 const startFormatted =
//                     startDate.toLocaleDateString(
//                         "en-IN",
//                         {
//                             day: "numeric",
//                             month: "short",
//                             year: "numeric",
//                         }
//                     );


//                 const endFormatted =
//                     endDate.toLocaleDateString(
//                         "en-IN",
//                         {
//                             day: "numeric",
//                             month: "short",
//                             year: "numeric",
//                         }
//                     );


//                 deliveryDisplay =
//                     `${startFormatted} – ${endFormatted}`;
//             }


//             // ==============================
//             // UPDATE UI
//             // ==============================

//             deliveryText.textContent =
//                 deliveryDisplay;
//         }


//         // Courier
//         const courierText =
//             deliveryCards[1]
//                 .querySelector("p");

//         if (courierText) {

//             courierText.textContent =
//                 latestOrder.courier ||
//                 "Will be assigned soon";
//         }


//         // Tracking
//         const trackingText =
//             deliveryCards[2]
//                 .querySelector("p");

//         if (trackingText) {

//             trackingText.textContent =
//                 latestOrder.trackingNumber ||
//                 "Available after shipment";
//         }
//     }
// }

// // =====================================
// // BELLA SEVEN - SILENT ORDER POLLING
// // =====================================

// let orderPollingTimer = null;

// function startOrderPolling() {

//     if (orderPollingTimer) {
//         clearInterval(orderPollingTimer);
//     }

//     orderPollingTimer = setInterval(async () => {

//         if (document.hidden) {
//             return;
//         }

//         try {

//             const res = await fetch(
//                 `/api/orders/single/${orderId}`,
//                 {
//                     cache: "no-store",
//                 }
//             );

//             if (!res.ok) {
//                 throw new Error(
//                     "Unable to check latest order"
//                 );
//             }

//             const latestOrder =
//                 await res.json();

//             // Same data → nothing happens
//             if (
//                 latestOrder.status === order.status &&
//                 JSON.stringify(
//                     latestOrder.statusHistory || []
//                 ) ===
//                 JSON.stringify(
//                     order.statusHistory || []
//                 ) &&
//                 latestOrder.estimatedDelivery ===
//                 order.estimatedDelivery &&
//                 latestOrder.courier ===
//                 order.courier &&
//                 latestOrder.trackingNumber ===
//                 order.trackingNumber
//             ) {
//                 return;
//             }

//             // Only update changed UI
//             updateOrderStatusUI(latestOrder);

//             // Save latest order
//             order = latestOrder;

//         } catch (err) {

//             console.error(
//                 "Silent order status check failed:",
//                 err
//             );

//         }

//     }, 10000);
// }

// startOrderPolling();

// // ===========================
// // JOURNEY HISTORY TOGGLE
// // ===========================

// function toggleJourneyHistory() {

//     const timeline =
//         document.getElementById("timelineContainer");

//     const button =
//         document.getElementById("journeyToggle");

//     const arrow =
//         document.getElementById("journeyArrow");

//     const viewText =
//         button?.querySelector(".journey-view-text");

//     if (!timeline || !button || !arrow) {
//         return;
//     }

//     const isCollapsed =
//         timeline.classList.contains("collapsed");

//     if (isCollapsed) {

//         timeline.classList.remove("collapsed");

//         button.setAttribute(
//             "aria-expanded",
//             "true"
//         );

//         arrow.classList.add("open");

//         if (viewText) {
//             viewText.textContent = "Hide Journey";
//         }

//     } else {

//         timeline.classList.add("collapsed");

//         button.setAttribute(
//             "aria-expanded",
//             "false"
//         );

//         arrow.classList.remove("open");

//         if (viewText) {
//             viewText.textContent = "View Journey";
//         }

//     }
// }


// // =====================================
// // AUTO REFRESH ORDER STATUS
// // =====================================

// // setInterval(() => {
// //     window.location.reload();
// // }, 10000);




// async function downloadInvoice() {
//     await generateInvoiceV3(order);
// }
