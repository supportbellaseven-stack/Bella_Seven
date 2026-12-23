
const PINCODE_API_BASE = "https://api.postalpincode.in/pincode";

const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
const MAX_CACHE_ENTRIES = 500;

const pincodeCache = new Map();

async function lookupPincode(pincode) {
  const pin = String(pincode || "").trim();

  // Validate Indian PIN format
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    const error = new Error("Please enter a valid 6-digit PIN code.");
    error.statusCode = 400;
    throw error;
  }

  // Check cache
  const cached = pincodeCache.get(pin);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `${PINCODE_API_BASE}/${encodeURIComponent(pin)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      const error = new Error("PIN lookup service is temporarily unavailable.");
      error.statusCode = 503;
      throw error;
    }

    const result = await response.json();

    if (
      !Array.isArray(result) ||
      !result[0] ||
      result[0].Status !== "Success" ||
      !Array.isArray(result[0].PostOffice) ||
      result[0].PostOffice.length === 0
    ) {
      const error = new Error("This PIN code was not found.");
      error.statusCode = 404;
      throw error;
    }

    const offices = result[0].PostOffice;

    // All returned offices must belong to the requested PIN
    const matchingOffices = offices.filter(
      (office) => String(office.Pincode) === pin
    );

    if (matchingOffices.length === 0) {
      const error = new Error("This PIN code could not be verified.");
      error.statusCode = 404;
      throw error;
    }

    const states = [
      ...new Set(
        matchingOffices
          .map((office) => String(office.State || "").trim())
          .filter(Boolean)
      ),
    ];

    const districts = [
      ...new Set(
        matchingOffices
          .map((office) => String(office.District || "").trim())
          .filter(Boolean)
      ),
    ];

    // Do not guess if the postal records conflict
    if (states.length !== 1 || districts.length !== 1) {
      const error = new Error(
        "PIN code location details need manual verification."
      );
      error.statusCode = 503;
      throw error;
    }

    const localities = [
      ...new Set(
        matchingOffices
          .map((office) => {
            const block = String(office.Block || "").trim();

            if (block && !["NA", "N/A", "NULL"].includes(block.toUpperCase())) {
              return block;
            }

            return String(office.Name || "").trim();
          })
          .filter(Boolean)
      ),
    ];

    const postOffices = matchingOffices.map((office) => ({
      name: String(office.Name || "").trim(),
      branchType: String(office.BranchType || "").trim(),
      deliveryStatus: String(office.DeliveryStatus || "").trim(),
    }));

    const data = {
      pincode: pin,
      state: states[0],
      district: districts[0],
      // Postal locality/block, not guaranteed to be the municipal city
      city: localities[0] || "",
      localities,
      postOffices,
      hasPostalDeliveryOffice: postOffices.some(
        (office) =>
          office.deliveryStatus.toLowerCase() === "delivery"
      ),
    };

    // Keep cache bounded
    if (pincodeCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = pincodeCache.keys().next().value;

      if (oldestKey) {
        pincodeCache.delete(oldestKey);
      }
    }

    pincodeCache.set(pin, {
      data,
      timestamp: Date.now(),
    });

    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      const timeoutError = new Error("PIN lookup timed out. Please try again.");
      timeoutError.statusCode = 503;
      throw timeoutError;
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  lookupPincode,
};
