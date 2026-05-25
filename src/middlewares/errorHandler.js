const { ApiError } = require("../utils/errors");

const errorHandler = (err, req, res, next) => {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      message: err.message,
      details: err.details,
    });
  }

  if (err.name === "SequelizeValidationError" || err.name === "SequelizeDatabaseError") {
    return res.status(400).json({
      message: "Invalid request data",
      details: err.message,
    });
  }

  console.error(err);
  return res.status(500).json({
    message: "Internal server error",
  });
};

module.exports = {
  errorHandler,
};
