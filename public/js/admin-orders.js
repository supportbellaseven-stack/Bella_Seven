// fetch("/api/orders")
//   .then(res => res.json())
//   .then(data => {

//     const ordersBox = document.getElementById("orders");

//     let totalRevenue = 0;
//     let pending = 0;

//     document.getElementById("totalOrders").innerText = data.length;

//     data.forEach(order => {
//       totalRevenue += order.totalAmount;

//       if(order.status === "Placed"){
//         pending++;
//       }

//       const div = document.createElement("div");
//       div.className = "order-card";
//       div.innerHTML = `
//         <h4>Order ID: ${order._id}</h4>
//         <p>User ID: ${order.userId}</p>
//         <p>Total: ₹${order.totalAmount}</p>
//         <p>Status: <span class="status">${order.status}</span></p>
//         <p>Date: ${new Date(order.createdAt).toLocaleDateString()}</p>
//       `;

//       ordersBox.appendChild(div);
//     });

//     document.getElementById("totalRevenue").innerText = "₹" + totalRevenue;
//     document.getElementById("pendingOrders").innerText = pending;
//   });

// function logout(){
//   localStorage.removeItem("adminLoggedIn");
//   window.location.href="/admin-login.html";
// }
