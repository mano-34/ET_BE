const express = require("express");

const { getMonthlyInsights, getExpensePrediction } = require("../controllers/insightController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getMonthlyInsights);
router.get("/prediction", getExpensePrediction);

module.exports = router;
