const userToken = localStorage.getItem("userToken");
const orderNumber = document.getElementById("orderNumber");
const paymentMethod = document.getElementById("paymentMethod");

const viewOrdersBtn = document.getElementById("viewOrdersBtn");
const continueShoppingBtn = document.getElementById("continueShoppingBtn");

const params = new URLSearchParams(window.location.search);

const orderId = params.get("id");


async function loadOrder() {

  if (!orderId) return;

  try {

    const res = await fetch(`/api/orders/single/${orderId}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${userToken}`
      }
    });

    if (!res.ok) {
      throw new Error("Unable to load order details");
    }

    const order = await res.json();

    orderNumber.textContent =
      "BS-" + order._id.slice(-6).toUpperCase();

    paymentMethod.textContent =
      order.paymentMethod || "Not available";

  } catch (err) {

    console.error(err);

  }

}

loadOrder();

viewOrdersBtn.addEventListener("click", () => {

  window.location.href = "order-history.html";

});

continueShoppingBtn.addEventListener("click", () => {

  window.location.href = "../index.html";

});