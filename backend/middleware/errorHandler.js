// middleware/errorHandler.js — Global error handling middleware

const errorHandler = (err, req, res, next) => {
  // Log error in development
  if (process.env.NODE_ENV !== "production") {
    console.error("❌ Error:", err.message);
    console.error(err.stack);
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages.join(", ") });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    return res.status(409).json({ error: "Duplicate key error." });
  }

  // Mongoose cast error (invalid ObjectId / UUID)
  if (err.name === "CastError") {
    return res.status(400).json({ error: "Invalid ID format." });
  }

  // Default to 500 internal server error
  const statusCode = err.statusCode || 500;
  const message =
    process.env.NODE_ENV === "production"
      ? "An unexpected error occurred."
      : err.message || "An unexpected error occurred.";

  res.status(statusCode).json({ error: message });
};

module.exports = errorHandler;
