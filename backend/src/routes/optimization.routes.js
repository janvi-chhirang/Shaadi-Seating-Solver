
import express from "express";
import optimizationController from "../controllers/optimization.controller.js";

const router = express.Router();

router.post(
  "/:weddingId/optimize",
  optimizationController.optimizeWedding
);

export default router;
