const Transaction = require("../models/Transaction");

const buildDateFilter = ({ from, to }) => {
  if (!from && !to) {
    return null;
  }

  const startValue = from || to;
  const endValue = to || from;
  const startDate = new Date(startValue);
  const endDate = new Date(endValue);

  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  return {
    $gte: startDate,
    $lte: endDate
  };
};

const addTransaction = async (req, res, next) => {
  try {
    const { amount, category, type, date, note } = req.body;

    if (amount === undefined || !category || !type) {
      res.status(400);
      throw new Error("Amount, category, and type are required.");
    }

    const transaction = await Transaction.create({
      userId: req.user._id,
      amount,
      category,
      type,
      date,
      note
    });

    res.status(201).json({
      success: true,
      message: "Transaction added successfully.",
      transaction
    });
  } catch (error) {
    next(error);
  }
};

const getUserTransactions = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const query = { userId: req.user._id };
    const dateFilter = buildDateFilter({ from, to });

    if (dateFilter) {
      query.date = dateFilter;
    }

    const transactions = await Transaction.find(query).sort({
      date: -1,
      createdAt: -1
    });

    res.status(200).json({
      success: true,
      count: transactions.length,
      transactions
    });
  } catch (error) {
    next(error);
  }
};

const updateTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, category, type, date, note } = req.body;

    const transaction = await Transaction.findOne({
      _id: id,
      userId: req.user._id
    });

    if (!transaction) {
      res.status(404);
      throw new Error("Transaction not found.");
    }

    if (amount !== undefined) {
      transaction.amount = amount;
    }

    if (category !== undefined) {
      transaction.category = category;
    }

    if (type !== undefined) {
      transaction.type = type;
    }

    if (date !== undefined) {
      transaction.date = date;
    }

    if (note !== undefined) {
      transaction.note = note;
    }

    const updatedTransaction = await transaction.save();

    res.status(200).json({
      success: true,
      message: "Transaction updated successfully.",
      transaction: updatedTransaction
    });
  } catch (error) {
    next(error);
  }
};

const deleteTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;

    const transaction = await Transaction.findOne({
      _id: id,
      userId: req.user._id
    });

    if (!transaction) {
      res.status(404);
      throw new Error("Transaction not found.");
    }

    await transaction.deleteOne();

    res.status(200).json({
      success: true,
      message: "Transaction deleted successfully."
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addTransaction,
  getUserTransactions,
  updateTransaction,
  deleteTransaction
};
