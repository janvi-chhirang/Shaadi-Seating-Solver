
import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";
import guestRoutes from "./routes/guest.routes.js";
import tableRoutes from "./routes/table.routes.js";
import constraintRoutes from "./routes/constraint.routes.js";
import assignmentRoutes from "./routes/assignment.routes.js";
import optimizationRoutes from "./routes/optimization.routes.js";
import weddingRoutes from "./routes/wedding.routes.js";

import authenticateOrganizer from "./middlewares/auth.middleware.js";
import errorMiddleware from "./middlewares/error.middleware.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Shaadi Seating Solver API is running!",
  });
});

// Public authentication routes
app.use("/api/auth", authRoutes);

// All wedding APIs require authentication
app.use("/api/weddings", authenticateOrganizer);

app.use("/api/weddings", guestRoutes);
app.use("/api/weddings", tableRoutes);
app.use("/api/weddings", constraintRoutes);
app.use("/api/weddings", assignmentRoutes);
app.use("/api/weddings", optimizationRoutes);
app.use("/api/weddings", weddingRoutes);

app.use(errorMiddleware);

export default app;

