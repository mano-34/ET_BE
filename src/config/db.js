const mongoose = require("mongoose");

const { mongoURI } = require("./env");

const connectDB = async () => {
  if (!mongoURI) {
    throw new Error("MONGODB_URI is missing in environment variables.");
  }

  await mongoose.connect(mongoURI);
  console.log("MongoDB connected");
};

module.exports = connectDB;
