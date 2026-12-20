
import guestRepository from "../repositories/guest.repository.js";
import tableRepository from "../repositories/table.repository.js";
import constraintRepository from "../repositories/constraint.repository.js";

import solverService from "./solver.service.js";
import assignmentService from "./assignment.service.js";
import weddingService from "./wedding.service.js";

class OptimizationService {
  async optimizeWedding(weddingId, organizerId) {
    // 1. Validate wedding ID.
    if (!weddingId) {
      const error = new Error("Wedding ID is required");
      error.statusCode = 400;
      throw error;
    }

    // 2. Reject past or otherwise non-editable weddings.
    await weddingService.assertWeddingEditable(
      weddingId,
      organizerId
    );

    // 3. Fetch wedding data from DynamoDB.
    const [guests, tables, constraints] = await Promise.all([
      guestRepository.getGuestsByWedding(weddingId),
      tableRepository.getTablesByWedding(weddingId),
      constraintRepository.getConstraintsByWedding(weddingId),
    ]);

    if (!guests.length) {
      const error = new Error("No guests found for this wedding");
      error.statusCode = 400;
      throw error;
    }

    if (!tables.length) {
      const error = new Error("No tables found for this wedding");
      error.statusCode = 400;
      throw error;
    }

    // 4. Prepare clean input for Python optimizer.
    const payload = {
      guests: guests.map((guest) => ({
        guestId: guest.guestId,
        name: guest.name,
        familyId: guest.familyId ?? null,
        requiresAccessibleSeating:
          guest.requiresAccessibleSeating ?? false,
      })),

      tables: tables.map((table) => ({
        tableId: table.tableId,
        tableNumber: table.tableNumber,
        capacity: table.capacity,
        zone: table.zone,
        accessible: table.accessible ?? false,
      })),

      constraints: constraints.map((constraint) => ({
        constraintType: constraint.constraintType,
        guestIds: constraint.guestIds,
        priority: constraint.priority,
        preferencePriority:
          constraint.preferencePriority ?? "MEDIUM",

        ...(constraint.zone != null && {
          zone: constraint.zone,
        }),

        ...(constraint.tableId != null && {
          tableId: constraint.tableId,
        }),
      })),
    };

    // 5. Call Python optimizer.
    const solverResult = await solverService.optimizeSeating(payload);

    if (
      !solverResult ||
      !["OPTIMAL", "FEASIBLE"].includes(solverResult.status)
    ) {
      const error = new Error(
        solverResult?.message ||
        "No valid seating arrangement found"
      );

      error.statusCode = 422;
      throw error;
    }

    if (!Array.isArray(solverResult.assignments)) {
      const error = new Error(
        "Optimizer returned an invalid assignments response"
      );

      error.statusCode = 502;
      throw error;
    }

    // 6. Convert table assignments into individual seat assignments.
    const seatCounters = new Map();

    const assignments = solverResult.assignments.map((assignment) => {
      const nextSeat =
        (seatCounters.get(assignment.tableId) || 0) + 1;

      seatCounters.set(assignment.tableId, nextSeat);

      return {
        guestId: assignment.guestId,
        tableId: assignment.tableId,
        seatNumber: nextSeat,
      };
    });

    // 7. Validate and save through existing assignment lifecycle.
    const draft = await assignmentService.createDraft(
      weddingId,
      assignments,
      organizerId
    );

    // 8. Return optimization metadata and saved draft.
    return {
      solverStatus: solverResult.status,
      objectiveValue: solverResult.objectiveValue ?? null,
      version: draft.version,
      runId: draft.runId,
      status: draft.status,
      assignmentCount: draft.assignmentCount,
      assignments: draft.assignments,
    };
  }
}

export default new OptimizationService();

