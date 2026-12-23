// ======================================
// BELLA SEVEN
// PREMIUM INVOICE GENERATOR V3
// ======================================

const green = [11, 61, 46];
const gold = [212, 175, 55];

async function generateInvoiceV3(order) {

  const { jsPDF } = window.jspdf;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  // Logo
  const logo = new Image();
  logo.src = "../images/logo/bella-gold-B7.png";

  await new Promise(resolve => {
    logo.onload = resolve;
  });

  // QR

  const userToken = localStorage.getItem("userToken");

  const qrRes = await fetch(`/api/orders/qrcode/${order._id}`, {
    headers: {
      "Authorization": `Bearer ${userToken}`,
    },
  });

  const qrData = await qrRes.json();
  const qrImage = qrData.qrImage;

  let startY = 0;

  // -----------------------------
  // HEADER
  // -----------------------------

  function drawHeader() {

    doc.setFillColor(...green);
    doc.rect(0, 0, 210, 26, "F");

    doc.addImage(
      logo,
      "PNG",
      8,
      3,
      22,
      22
    );

    doc.setTextColor(255);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);

    doc.text(
      "BELLA SEVEN",
      105,
      14,
      { align: "center" }
    );

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");

    doc.text(
      "Premium Jewellery",
      105,
      22,
      { align: "center" }
    );

    doc.setTextColor(...green);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);

    doc.text(
      "INVOICE",
      20,
      42
    );

    doc.setDrawColor(...gold);

    doc.line(
      20,
      46,
      190,
      46
    );

    startY = 58;

  }


  function checkPageBreak(requiredHeight) {

    const pageHeight = doc.internal.pageSize.getHeight();
    const bottomMargin = 25;

    if (startY + requiredHeight > pageHeight - bottomMargin) {

      doc.addPage();

      drawHeader();

      startY = 58;

      return true;

    }

    return false;

  }



  // NEXT PHASE

  function drawInvoiceCustomer() {

    let leftY = 58;
    let rightY = 58;

    // =========================
    // LEFT : Invoice Information
    // =========================

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...green);

    doc.text("Invoice Information", 20, leftY);

    leftY += 8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(40);

    doc.text("Invoice No :", 20, leftY);
    doc.text(`BS-${order._id.slice(-6).toUpperCase()}`, 45, leftY);

    leftY += 8;

    doc.text("Order ID :", 20, leftY);
    doc.text(order._id, 45, leftY);

    leftY += 8;

    doc.text("Date :", 20, leftY);
    doc.text(
      new Date(order.createdAt).toLocaleDateString("en-IN"),
      45,
      leftY
    );

    leftY += 8;

    doc.text("Payment :", 20, leftY);
    doc.text(order.paymentMethod, 45, leftY);

    leftY += 8;

    doc.text("Status :", 20, leftY);
    doc.text(order.status, 45, leftY);

    // Vertical Divider
    doc.setDrawColor(...gold);
    doc.setLineWidth(0.35);

    doc.line(
      105,   // X Position
      46,    // Top Y
      105,   // Same X
      108    // Bottom Y
    );

    // =========================
    // RIGHT : Customer Details
    // =========================

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...green);

    doc.text("Customer Details", 112, rightY);

    rightY += 10;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(40);

    doc.text(`Name : ${order.fullName}`, 112, rightY);

    rightY += 8;

    doc.text(`Mobile : ${order.mobile}`, 112, rightY);

    rightY += 8;

    doc.text("Address :", 112, rightY);

    const address = doc.splitTextToSize(order.address, 58);

    doc.text(address, 132, rightY);

    // Divider
    startY = 108;

    doc.setDrawColor(...gold);
    doc.setLineWidth(0.4);
    doc.line(20, startY, 190, startY);



  }

  function drawProductTableHeader() {

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...green);

    doc.text("Ordered Products", 20, startY);

    startY += 8;

    doc.setDrawColor(...gold);
    doc.line(20, startY, 190, startY);

    startY += 8;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(40);

    doc.text("Product", 20, startY);
    doc.text("Qty", 100, startY);
    doc.text("Price", 135, startY);
    doc.text("Total", 180, startY, { align: "right" });

    startY += 4;

    doc.setDrawColor(220);
    doc.line(20, startY, 190, startY);

    startY += 8;

  }

  function drawProducts() {

    startY += 8;

    drawProductTableHeader();


    // Products Loop



    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    order.items.forEach((item) => {

      if (checkPageBreak(10)) {

        drawProductTableHeader();

      }

      const productName =
        item.name.length > 28
          ? item.name.substring(0, 28) + "..."
          : item.name;

      doc.text(productName, 20, startY);

      doc.text(
        String(item.qty),
        103,
        startY
      );

      doc.text(
        `Rs. ${Number(item.price).toLocaleString("en-IN")}`,
        130,
        startY
      );

      doc.text(
        `Rs. ${Number(item.price * item.qty).toLocaleString("en-IN")}`,
        185,
        startY,
        { align: "right" }
      );

      startY += 8;

    });

    doc.setDrawColor(...gold);

    doc.line(
      20,
      startY,
      190,
      startY
    );

    startY += 8;

  }


  // =============================
  // ORDER SUMMARY
  // =============================
  function drawSummary() {

    if (checkPageBreak(90)) {

      // Summary ko nayi page se start karna hai

    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...green);

    doc.text("Order Summary", 20, startY);

    startY += 6;

    // summary value 

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(40);

    doc.text("Subtotal", 120, startY);
    doc.text(
      `Rs. ${Number(order.subtotal).toLocaleString("en-IN")}`,
      190,
      startY,
      { align: "right" }
    );

    startY += 8;

    doc.text("GST (3%)", 120, startY);
    doc.text(
      `Rs. ${Number(order.gst).toLocaleString("en-IN")}`,
      190,
      startY,
      { align: "right" }
    );

    startY += 8;

    doc.text("Discount", 120, startY);
    doc.text(
      `Rs. ${Number(order.discount).toLocaleString("en-IN")}`,
      190,
      startY,
      { align: "right" }
    );

    startY += 8;

    // grand total 

    doc.setDrawColor(...gold);
    doc.line(105, startY, 193, startY);

    startY += 6;

    doc.setFillColor(248, 245, 232);

    doc.roundedRect(
      105,
      startY - 5,
      90,
      15,
      2,
      2,
      "F"
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);

    doc.text("Grand Total", 115, startY + 4);

    doc.text(
      `Rs. ${Number(order.totalAmount).toLocaleString("en-IN")}`,
      190,
      startY + 4,
      { align: "right" }
    );

    // startY += 20;

    startY += 6;

  }


  // =============================
  // footer 
  // =============================


  function drawFooter() {

    startY += 5;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...green);

    doc.text("Scan To Verify", 20, startY);

    doc.addImage(
      qrImage,
      "PNG",
      20,
      startY + 4,
      30,
      30
    );

    // doc.addImage(
    //   logo,
    //   "PNG",
    //   145,
    //   startY + 2,
    //   22,
    //   22
    // );


    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...green);

    doc.text(
      "Authorized by Bella Seven",
      135,
      startY + 18
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(110);

    doc.text(
      "This is a computer generated invoice.",
      135,
      startY + 25
    );

    doc.text(
      "No signature required.",
      135,
      startY + 30
    );

    const footerY = startY + 42;

    doc.setDrawColor(...gold);
    doc.line(20, footerY, 190, footerY);

    // thanku you 

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...green);

    doc.text(
      "Thank You For Shopping With Bella Seven",
      105,
      footerY + 10,
      { align: "center" }
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100);

    doc.text(
      "www.bellaseven.in",
      105,
      footerY + 18,
      { align: "center" }
    );


  }



  drawHeader();

  drawInvoiceCustomer();

  drawProducts();

  drawSummary();

  drawFooter();

  doc.save(`BellaSeven-Invoice-${order._id}.pdf`);
}