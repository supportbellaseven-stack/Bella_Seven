const jwt = require("jsonwebtoken");

function userAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Customer authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Customer token hi accept hoga
    if (decoded.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Customer access denied",
      });
    }

    req.user = decoded;

    next();

  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired customer token",
    });
  }
}

module.exports = userAuth;