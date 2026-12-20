
import express from "express";
import assignmentController from "../controllers/assignment.controller.js";

const router = express.Router();

// Create a new draft arrangement
router.post(
  "/:weddingId/assignments",
  assignmentController.createDraft
);

// Get currently active arrangement
router.get(
  "/:weddingId/assignments/active",
  assignmentController.getActiveAssignments
);

// Get all published arrangement versions
router.get(
  "/:weddingId/assignments/versions",
  assignmentController.getPublishedVersions
);

// Restore a previously published arrangement
router.post(
  "/:weddingId/assignments/:version/restore",
  assignmentController.restoreVersion
);

// Permanently delete an inactive published arrangement
router.delete(
  "/:weddingId/assignments/:version",
  assignmentController.deletePublishedVersion
);

// Get a specific arrangement version
router.get(
  "/:weddingId/assignments/:version",
  assignmentController.getAssignments
);

// Manually move a guest in a draft
router.patch(
  "/:weddingId/assignments/:version/guests/:guestId",
  assignmentController.moveGuest
);

// Publish a draft arrangement
router.post(
  "/:weddingId/assignments/:version/publish",
  assignmentController.publishVersion
);

export default router;
