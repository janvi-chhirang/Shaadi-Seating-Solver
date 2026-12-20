
import { Router } from "express";
import tableController from "../controllers/table.controller.js";

const router = Router();

// Create a table
router.post(
  "/:weddingId/tables",
  tableController.createTable
);

// Get all tables of a wedding
router.get(
  "/:weddingId/tables",
  tableController.getTables
);

// Get one table
router.get(
  "/:weddingId/tables/:tableId",
  tableController.getTable
);

// Update table
router.put(
  "/:weddingId/tables/:tableId",
  tableController.updateTable
);

// Delete table
router.delete(
  "/:weddingId/tables/:tableId",
  tableController.deleteTable
);

export default router;
