export default function devOrganizer(req, res, next) {
  if (process.env.NODE_ENV === "production") {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  req.organizerId = "DEV_OWNER";
  next();
}