
import { randomUUID } from "crypto";
import tableRepository from "../repositories/table.repository.js";
import assignmentRepository from "../repositories/assignment.repository.js";
import weddingService from "./wedding.service.js";

class TableService {
  // Create a table
  async createTable(weddingId, tableData, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);

    if (!weddingId || typeof weddingId !== "string") {
      throw new Error("Valid wedding ID is required");
    }

    if (
      !tableData ||
      typeof tableData !== "object" ||
      Array.isArray(tableData)
    ) {
      throw new Error("Table details are required");
    }

    const {
      tableNumber,
      capacity = 10,
      zone = "GENERAL",
      accessible = false,
    } = tableData;

    if (!Number.isInteger(tableNumber) || tableNumber <= 0) {
      throw new Error("Table number must be a positive integer");
    }

    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error("Table capacity must be a positive integer");
    }

    const allowedZones = ["FAMILY", "FRIENDS", "VIP", "GENERAL"];

    if (
      typeof zone !== "string" ||
      !allowedZones.includes(zone.toUpperCase())
    ) {
      throw new Error(
        `Zone must be one of: ${allowedZones.join(", ")}`
      );
    }

    if (typeof accessible !== "boolean") {
      throw new Error("Accessible must be a boolean");
    }

    const existingTables =
      await tableRepository.getTablesByWedding(weddingId);

    const duplicate = existingTables.some(
      (table) => table.tableNumber === tableNumber
    );

    if (duplicate) {
      const error = new Error(
        `Table number ${tableNumber} already exists`
      );
      error.statusCode = 409;
      throw error;
    }

    const table = {
      weddingId,
      tableId: randomUUID(),
      tableNumber,
      capacity,
      zone: zone.toUpperCase(),
      accessible,
    };

    return tableRepository.createTable(table);
  }

  // Get all tables of a wedding
  async getTables(weddingId) {
    if (!weddingId) {
      throw new Error("Wedding ID is required");
    }

    return tableRepository.getTablesByWedding(weddingId);
  }

  // Get one table
  async getTable(weddingId, tableId) {
    if (!weddingId || !tableId) {
      throw new Error("Wedding ID and Table ID are required");
    }

    const table = await tableRepository.getTable(weddingId, tableId);

    if (!table) {
      const error = new Error("Table not found");
      error.statusCode = 404;
      throw error;
    }

    return table;
  }

  // Update table details
  async updateTable(weddingId, tableId, updates, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);

    if (!weddingId || !tableId) {
      throw new Error("Wedding ID and Table ID are required");
    }

    if (
      !updates ||
      typeof updates !== "object" ||
      Array.isArray(updates)
    ) {
      throw new Error("Valid update data is required");
    }

    const allowedFields = [
      "tableNumber",
      "capacity",
      "zone",
      "accessible",
    ];

    const filteredUpdates = {};

    for (const field of allowedFields) {
      if (Object.hasOwn(updates, field)) {
        filteredUpdates[field] = updates[field];
      }
    }

    if (Object.keys(filteredUpdates).length === 0) {
      throw new Error("No valid fields provided for update");
    }

    if (
      filteredUpdates.tableNumber !== undefined &&
      (!Number.isInteger(filteredUpdates.tableNumber) ||
        filteredUpdates.tableNumber <= 0)
    ) {
      throw new Error("Table number must be a positive integer");
    }

    if (
      filteredUpdates.capacity !== undefined &&
      (!Number.isInteger(filteredUpdates.capacity) ||
        filteredUpdates.capacity <= 0)
    ) {
      throw new Error("Table capacity must be a positive integer");
    }

    if (filteredUpdates.zone !== undefined) {
      const allowedZones = ["FAMILY", "FRIENDS", "VIP", "GENERAL"];

      if (
        typeof filteredUpdates.zone !== "string" ||
        !allowedZones.includes(filteredUpdates.zone.toUpperCase())
      ) {
        throw new Error("Invalid table zone");
      }

      filteredUpdates.zone = filteredUpdates.zone.toUpperCase();
    }

    if (
      filteredUpdates.accessible !== undefined &&
      typeof filteredUpdates.accessible !== "boolean"
    ) {
      throw new Error("Accessible must be a boolean");
    }

    const existingTable = await this.getTable(weddingId, tableId);

    if (filteredUpdates.tableNumber !== undefined) {
      const tables =
        await tableRepository.getTablesByWedding(weddingId);

      const duplicate = tables.some(
        (table) =>
          table.tableNumber === filteredUpdates.tableNumber &&
          table.tableId !== tableId
      );

      if (duplicate) {
        const error = new Error(
          `Table number ${filteredUpdates.tableNumber} already exists`
        );
        error.statusCode = 409;
        throw error;
      }
    }

    // Prevent capacity from dropping below active table occupancy.
    if (filteredUpdates.capacity !== undefined) {
      const activeVersion =
        await assignmentRepository.getActiveVersion(weddingId);

      if (activeVersion) {
        const assignments =
          await assignmentRepository.getAssignmentsByTable(
            weddingId,
            activeVersion,
            tableId
          );

        if (assignments.length > filteredUpdates.capacity) {
          const error = new Error(
            `Cannot reduce capacity of Table ${existingTable.tableNumber} to ${filteredUpdates.capacity}. It currently has ${assignments.length} assigned guests.`
          );
          error.statusCode = 409;
          throw error;
        }
      }
    }

    return tableRepository.updateTable(
      weddingId,
      tableId,
      filteredUpdates
    );
  }

  // Delete a table
  async deleteTable(weddingId, tableId, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);

    if (!weddingId || !tableId) {
      throw new Error("Wedding ID and Table ID are required");
    }

    const table = await this.getTable(weddingId, tableId);

    const activeVersion =
      await assignmentRepository.getActiveVersion(weddingId);

    if (activeVersion) {
      const assignments =
        await assignmentRepository.getAssignmentsByTable(
          weddingId,
          activeVersion,
          tableId
        );

      if (assignments.length > 0) {
        const error = new Error(
          `Cannot delete Table ${table.tableNumber} because it has ${assignments.length} assigned guests.`
        );

        error.statusCode = 409;
        throw error;
      }
    }

    return tableRepository.deleteTable(weddingId, tableId);
  }
}

export default new TableService();
