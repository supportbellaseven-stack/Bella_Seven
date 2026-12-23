
const { lookupPincode } = require("./pincodeService");

function createValidationError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function cleanText(value, fieldName, maxLength, required = true) {
  if (typeof value !== "string") {
    if (!required && (value === undefined || value === null)) {
      return "";
    }

    throw createValidationError(`Please provide a valid ${fieldName}.`);
  }

  const cleaned = value.trim().replace(/\s+/g, " ");

  if (required && !cleaned) {
    throw createValidationError(`Please enter ${fieldName}.`);
  }

  if (cleaned.length > maxLength) {
    throw createValidationError(`${fieldName} is too long.`);
  }

  return cleaned;
}

function normalizeIndianMobile(value) {
  if (typeof value !== "string") {
    throw createValidationError("Please enter a valid mobile number.");
  }

  let mobile = value.replace(/\D/g, "");

  // Accept numbers entered with India's country code.
  if (mobile.length === 12 && mobile.startsWith("91")) {
    mobile = mobile.slice(2);
  }

  if (!/^[6-9][0-9]{9}$/.test(mobile)) {
    throw createValidationError(
      "Please enter a valid 10-digit Indian mobile number."
    );
  }

  return mobile;
}

function normalizeCoordinate(value, fieldName, min, max) {
  const coordinate = Number(value);

  if (
    value === undefined ||
    value === null ||
    value === "" ||
    !Number.isFinite(coordinate) ||
    coordinate < min ||
    coordinate > max
  ) {
    throw createValidationError(`Please select a valid map location (${fieldName}).`);
  }

  return coordinate;
}

function sameText(first, second) {
  return String(first || "").trim().toLowerCase() ===
    String(second || "").trim().toLowerCase();
}

async function validateDeliveryDetails({
  fullName,
  mobile,
  deliveryAddress,
}) {
  const customerName = cleanText(fullName, "full name", 100);
  const customerMobile = normalizeIndianMobile(mobile);

  if (
    !deliveryAddress ||
    typeof deliveryAddress !== "object" ||
    Array.isArray(deliveryAddress)
  ) {
    throw createValidationError("Please provide your delivery address.");
  }

  const houseNumber = cleanText(
    deliveryAddress.houseNumber,
    "house or flat number",
    100
  );

  const street = cleanText(
    deliveryAddress.street,
    "street or road",
    150
  );

  const landmark = cleanText(
    deliveryAddress.landmark,
    "landmark",
    150,
    false
  );

  const additionalInstructions = cleanText(
    deliveryAddress.additionalInstructions,
    "additional address instructions",
    500,
    false
  );

  const pincode = cleanText(
    deliveryAddress.pincode,
    "PIN code",
    6
  );

  if (!/^[1-9][0-9]{5}$/.test(pincode)) {
    throw createValidationError("Please enter a valid 6-digit PIN code.");
  }

  // Always verify PIN details on the server.
  const pinData = await lookupPincode(pincode);

  const city = cleanText(
    deliveryAddress.city,
    "locality or area",
    100
  );

  const matchingLocality = pinData.localities.find(
    (locality) => sameText(locality, city)
  );

  if (!matchingLocality) {
    throw createValidationError(
      "Please select a locality listed for your PIN code."
    );
  }

  // Reject conflicting client-supplied district/state values.
  if (
    deliveryAddress.district &&
    !sameText(deliveryAddress.district, pinData.district)
  ) {
    throw createValidationError(
      "The selected district does not match the PIN code."
    );
  }

  if (
    deliveryAddress.state &&
    !sameText(deliveryAddress.state, pinData.state)
  ) {
    throw createValidationError(
      "The selected state does not match the PIN code."
    );
  }

  // India coordinate bounds, including island territories.
  const latitude = normalizeCoordinate(
    deliveryAddress.latitude,
    "latitude",
    6,
    38.5
  );

  const longitude = normalizeCoordinate(
    deliveryAddress.longitude,
    "longitude",
    68,
    98.5
  );

  // Build the address on the server. Do not trust a client-generated
  // formattedAddress as the canonical delivery address.
  const addressParts = [
    houseNumber,
    street,
    landmark,
    matchingLocality,
    pinData.district,
    pinData.state,
    pincode,
    "India",
  ].filter(Boolean);

  const formattedAddress = addressParts.join(", ");

  return {
    fullName: customerName,
    mobile: customerMobile,

    deliveryAddress: {
      houseNumber,
      street,
      landmark,
      additionalInstructions,
      pincode,
      city: matchingLocality,
      district: pinData.district,
      state: pinData.state,
      latitude,
      longitude,
      formattedAddress,
    },

    // Keep legacy address compatibility for existing order displays.
    address: formattedAddress,
  };
}

module.exports = {
  validateDeliveryDetails,
};
