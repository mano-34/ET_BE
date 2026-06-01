const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const insightRoutes = require("./routes/insightRoutes");
const testRoutes = require("./routes/testRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/insights", insightRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api", testRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
