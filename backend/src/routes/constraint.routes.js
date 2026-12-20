
import express from "express";
import constraintController from "../controllers/constraint.controller.js";

const router = express.Router();

router.post(
  "/:weddingId/constraints",
  constraintController.createConstraint
);

router.get(
  "/:weddingId/constraints",
  constraintController.getConstraints
);

router.get(
  "/:weddingId/constraints/:constraintId",
  constraintController.getConstraint
);

router.put(
  "/:weddingId/constraints/:constraintId",
  constraintController.updateConstraint
);

router.delete(
  "/:weddingId/constraints/:constraintId",
  constraintController.deleteConstraint
);

export default router;
