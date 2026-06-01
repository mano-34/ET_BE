const jwt = require("jsonwebtoken");

const { jwtSecret } = require("../config/env");

const generateToken = (userId) => {
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is missing in environment variables.");
  }

  return jwt.sign({ userId }, jwtSecret, { expiresIn: "7d" });
};

module.exports = generateToken;
