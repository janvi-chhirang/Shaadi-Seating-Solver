
import tableService from "../services/table.service.js";

class TableController {
  // POST: Create a table
  async createTable(req, res, next) {
    try {
      const { weddingId } = req.params;

      const table = await tableService.createTable(
        weddingId,
        req.body,
        req.organizerId
      );

      return res.status(201).json({
        success: true,
        message: "Table created successfully",
        data: table,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET: Get all tables of a wedding
  async getTables(req, res, next) {
    try {
      const { weddingId } = req.params;

      const tables = await tableService.getTables(weddingId);

      return res.status(200).json({
        success: true,
        count: tables.length,
        data: tables,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET: Get one table
  async getTable(req, res, next) {
    try {
      const { weddingId, tableId } = req.params;

      const table = await tableService.getTable(
        weddingId,
        tableId
      );

      return res.status(200).json({
        success: true,
        data: table,
      });
    } catch (error) {
      next(error);
    }
  }

  // PUT: Update table
  async updateTable(req, res, next) {
    try {
      const { weddingId, tableId } = req.params;

      const table = await tableService.updateTable(
        weddingId,
        tableId,
        req.body,
        req.organizerId
      );

      return res.status(200).json({
        success: true,
        message: "Table updated successfully",
        data: table,
      });
    } catch (error) {
      next(error);
    }
  }

  // DELETE: Delete table
  async deleteTable(req, res, next) {
    try {
      const { weddingId, tableId } = req.params;

      const table = await tableService.deleteTable(
        weddingId,
        tableId,
        req.organizerId
      );

      return res.status(200).json({
        success: true,
        message: "Table deleted successfully",
        data: table,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new TableController();
