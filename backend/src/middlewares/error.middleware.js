
const errorMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // Log details on the server, not in the public response.
  if (statusCode >= 500) {
    console.error("Internal Server Error:", err);
  } else {
    console.warn("Request Error:", err.message);
  }

  const message =
    statusCode >= 500
      ? "An unexpected server error occurred."
      : err.message || "Request failed";

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default errorMiddleware;
