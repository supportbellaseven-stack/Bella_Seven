// ==========================================
// BELLA SEVEN
// HOMEPAGE OFFER BAR
// ==========================================

async function loadHomepageOffer() {
  try {

    const offerBar =
      document.getElementById("homepageOfferBar");

    const offerContent =
      document.getElementById(
        "homepageOfferContent"
      );

    const offerContentClone =
      document.getElementById(
        "homepageOfferContentClone"
      );


    if (
      !offerBar ||
      !offerContent ||
      !offerContentClone
    ) {
      return;
    }


    // ==========================================
    // FETCH HOMEPAGE OFFER
    // ==========================================

    const res = await fetch(
      "/api/coupon/homepage-offer",
      {
        cache: "no-store",
      }
    );


    if (!res.ok) {
      throw new Error(
        "Homepage offer API failed"
      );
    }


    const data = await res.json();


    // ==========================================
    // NO OFFER
    // ==========================================

    if (
      !data.success ||
      !data.offer
    ) {

      offerBar.style.display = "none";
      document.body.classList.remove("has-offer-bar");

      return;
    }


    const offer = data.offer;


    // ==========================================
    // CREATE OFFER TEXT
    // ==========================================

    let offerText = "";


    if (offer.type === "percent") {

      offerText =
        `SHOP FOR ₹${Number(
          offer.minOrder || 0
        ).toLocaleString("en-IN")} OR MORE — GET ${Number(
          offer.value
        )}% OFF — USE CODE ${offer.code}`;

    } else {

      offerText =
        `SHOP FOR ₹${Number(
          offer.minOrder || 0
        ).toLocaleString("en-IN")} OR MORE — GET ₹${Number(
          offer.value
        ).toLocaleString("en-IN")} OFF — USE CODE ${offer.code}`;

    }


    // ==========================================
    // CREATE SEPARATE OFFER ITEM
    // ==========================================

    function createOfferSequence(container) {

      container.innerHTML = "";

      for (let i = 0; i < 6; i++) {

        // OFFER
        const offerItem =
          document.createElement("span");

        offerItem.className =
          "homepage-offer-item";

        offerItem.textContent =
          offerText;


        // SEPARATOR
        const separator =
          document.createElement("span");

        separator.className =
          "homepage-offer-separator";

        separator.textContent = "✦";


        container.appendChild(
          offerItem
        );

        container.appendChild(
          separator
        );
      }
    }


    // ==========================================
    // CREATE TWO IDENTICAL TRACKS
    // ==========================================

    createOfferSequence(
      offerContent
    );

    createOfferSequence(
      offerContentClone
    );


    // ==========================================
    // SHOW BAR
    // ==========================================

    offerBar.style.display = "flex";
    document.body.classList.add("has-offer-bar");


  } catch (err) {

    console.error(
      "🔥 HOMEPAGE OFFER LOAD ERROR:",
      err
    );


    const offerBar =
      document.getElementById(
        "homepageOfferBar"
      );


    if (offerBar) {
      offerBar.style.display = "none";
    }
  }
}


// ==========================================
// INITIAL LOAD
// ==========================================

loadHomepageOffer();