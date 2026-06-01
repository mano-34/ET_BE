const Transaction = require("../models/Transaction");

const buildDateBounds = (query = {}, fallbackDate = new Date()) => {
  if (query.from || query.to) {
    const startValue = query.from || query.to;
    const endValue = query.to || query.from;
    const start = new Date(startValue);
    const end = new Date(endValue);

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    return { start, end };
  }

  const year = fallbackDate.getFullYear();
  const month = fallbackDate.getMonth();

  return {
    start: new Date(year, month, 1, 0, 0, 0, 0),
    end: new Date(year, month + 1, 1, 0, 0, 0, 0)
  };
};

const getMonthRange = (date = new Date(), query = {}) => {
  return buildDateBounds(query, date);
};

const getRecentExpenseMonths = async (userId, months = 6, query = {}) => {
  const matchStage = {
    userId,
    type: "expense"
  };

  if (query.from || query.to) {
    const { start, end } = buildDateBounds(query);
    matchStage.date = {
      $gte: start,
      $lte: end
    };
  }

  const results = await Transaction.aggregate([
    {
      $match: matchStage
    },
    {
      $group: {
        _id: {
          year: { $year: "$date" },
          month: { $month: "$date" }
        },
        totalExpense: { $sum: "$amount" }
      }
    },
    {
      $sort: {
        "_id.year": 1,
        "_id.month": 1
      }
    }
  ]);

  return results.slice(-months).map((item) => ({
    label: `${String(item._id.month).padStart(2, "0")}/${String(item._id.year).slice(-2)}`,
    totalExpense: Number(item.totalExpense.toFixed(2))
  }));
};

const getMonthlyInsights = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { start, end } = getMonthRange(new Date(), req.query);

    const [monthlySummary, categoryBreakdown, recentTransactions, recentExpenseMonths] = await Promise.all([
      Transaction.aggregate([
        {
          $match: {
            userId,
            date: { $gte: start, $lt: end }
          }
        },
        {
          $group: {
            _id: "$type",
            total: { $sum: "$amount" }
          }
        }
      ]),
      Transaction.aggregate([
        {
          $match: {
            userId,
            type: "expense",
            date: { $gte: start, $lt: end }
          }
        },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" }
          }
        },
        { $sort: { total: -1 } }
      ]),
      Transaction.find({
        userId,
        ...(req.query.from || req.query.to
          ? {
              date: {
                $gte: start,
                $lte: end
              }
            }
          : {})
      })
        .sort({ date: -1, createdAt: -1 })
        .limit(5),
      getRecentExpenseMonths(userId, 6, req.query)
    ]);

    const totals = monthlySummary.reduce(
      (acc, item) => {
        acc[item._id] = Number(item.total.toFixed(2));
        return acc;
      },
      { income: 0, expense: 0 }
    );

    const balance = Number((totals.income - totals.expense).toFixed(2));
    const totalExpense = totals.expense;
    const topCategory = categoryBreakdown[0] || null;
    const categoryData = categoryBreakdown.map((item) => ({
      category: item._id,
      amount: Number(item.total.toFixed(2)),
      percentage: totalExpense > 0 ? Number(((item.total / totalExpense) * 100).toFixed(1)) : 0
    }));

    const insights = [];

    if (topCategory) {
      insights.push(`You spent more on ${topCategory._id} this month.`);
    }

    if (balance >= 0) {
      insights.push("Your income is currently covering your monthly expenses.");
    } else {
      insights.push("Your expenses are higher than your income this month.");
    }

    if (categoryData.length > 1) {
      insights.push(`${categoryData[0].category} is your highest spending category right now.`);
    }

    if (recentExpenseMonths.length >= 2) {
      const latest = recentExpenseMonths[recentExpenseMonths.length - 1].totalExpense;
      const previous = recentExpenseMonths[recentExpenseMonths.length - 2].totalExpense;

      if (latest > previous) {
        insights.push("Expenses increased compared with the previous month.");
      } else if (latest < previous) {
        insights.push("Expenses decreased compared with the previous month.");
      }
    }

    res.status(200).json({
      success: true,
      summary: {
        month:
          req.query.from || req.query.to
            ? `${start.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} - ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
            : start.toLocaleString("en-US", { month: "long", year: "numeric" }),
        income: totals.income,
        expense: totals.expense,
        balance
      },
      categoryBreakdown: categoryData,
      recentTransactions,
      expenseTrend: recentExpenseMonths,
      insights: insights.slice(0, 4)
    });
  } catch (error) {
    next(error);
  }
};

const getExpensePrediction = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const recentExpenseMonths = await getRecentExpenseMonths(userId, 6, req.query);

    if (recentExpenseMonths.length === 0) {
      return res.status(200).json({
        success: true,
        prediction: {
          nextMonthExpense: 0,
          trend: "stable",
          basedOnMonths: 0
        }
      });
    }

    const totals = recentExpenseMonths.map((item) => item.totalExpense);
    const average = totals.reduce((sum, value) => sum + value, 0) / totals.length;

    let trendAdjustment = 0;
    if (totals.length >= 2) {
      trendAdjustment = totals[totals.length - 1] - totals[totals.length - 2];
    }

    const nextMonthExpense = Math.max(0, average + trendAdjustment * 0.5);
    const trend = trendAdjustment > 0 ? "upward" : trendAdjustment < 0 ? "downward" : "stable";

    res.status(200).json({
      success: true,
      prediction: {
        nextMonthExpense: Number(nextMonthExpense.toFixed(2)),
        trend,
        basedOnMonths: recentExpenseMonths.length
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMonthlyInsights,
  getExpensePrediction
};
