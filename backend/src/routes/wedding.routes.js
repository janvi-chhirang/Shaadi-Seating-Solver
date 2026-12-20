
import express from "express";
import weddingController from "../controllers/wedding.controller.js";

const router = express.Router();

router.post("/", weddingController.createWedding);
router.get("/", weddingController.getWeddings);
router.get("/archived", weddingController.getArchivedWeddings);
router.get("/:weddingId", weddingController.getWedding);
router.put("/:weddingId", weddingController.updateWedding);
router.delete("/:weddingId", weddingController.archiveWedding);
router.patch("/:weddingId/restore", weddingController.restoreWedding);

export default router;
