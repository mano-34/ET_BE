const getTestMessage = (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is working fine"
  });
};

module.exports = {
  getTestMessage
};
