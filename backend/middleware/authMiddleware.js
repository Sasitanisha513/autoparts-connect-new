
const jwt = require("jsonwebtoken");

// Verify user login token
const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please login to continue.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      "autoparts_secret_key"
    );

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Your login session is invalid or expired.",
    });
  }
};

// Allow only vendors
const verifyVendor = (req, res, next) => {
  if (!req.user || req.user.role !== "vendor") {
    return res.status(403).json({
      message: "Only vendors can access this resource.",
    });
  }

  next();
};

// Allow only customers
const verifyCustomer = (req, res, next) => {
  if (!req.user || req.user.role !== "customer") {
    return res.status(403).json({
      message: "Only customers can access this resource.",
    });
  }

  next();
};

// Allow only admins
const verifyAdmin = (req, res, next) => {
  console.log("ADMIN CHECK ROLE:", req.user?.role);
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Only admins can access this resource.",
    });
  }

  next();
};

module.exports = {
  verifyToken,
  verifyVendor,
  verifyCustomer,
  verifyAdmin,
};