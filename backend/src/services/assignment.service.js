import { randomUUID } from "crypto";

import assignmentRepository from "../repositories/assignment.repository.js";
import guestRepository from "../repositories/guest.repository.js";
import tableRepository from "../repositories/table.repository.js";
import constraintRepository from "../repositories/constraint.repository.js";
import weddingService from "./wedding.service.js";

class AssignmentService {
  fail(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
  }

  // Convert database assignment records into clean API response objects.

  async formatAssignments(weddingId, assignments) {
    const tables = await tableRepository.getTablesByWedding(weddingId);
    const guests = await guestRepository.getGuestsByWedding(weddingId);

    const guestMap = new Map(guests.map((guest) => [guest.guestId, guest]));

    const assignmentsByTable = new Map();

    for (const assignment of assignments) {
      if (!assignmentsByTable.has(assignment.tableId)) {
        assignmentsByTable.set(assignment.tableId, new Map());
      }

      assignmentsByTable
        .get(assignment.tableId)
        .set(assignment.seatNumber, assignment);
    }

    return tables
      .sort((a, b) => a.tableNumber - b.tableNumber)
      .map((table) => {
        const tableAssignments =
          assignmentsByTable.get(table.tableId) || new Map();

        const seats = Array.from({ length: table.capacity }, (_, index) => {
          const seatNumber = index + 1;
          const assignment = tableAssignments.get(seatNumber);

          if (!assignment) {
            return {
              seatNumber,
              guest: null,
            };
          }

          const guest = guestMap.get(assignment.guestId);

          return {
            seatNumber,
            guest: {
              guestId: assignment.guestId,
              guestName: guest?.name ?? "Unknown guest",
            },
          };
        });

        return {
          tableId: table.tableId,
          tableNumber: table.tableNumber,
          capacity: table.capacity,
          zone: table.zone,
          accessible: table.accessible,
          seats,
        };
      });
  }

  async createDraft(weddingId, assignments, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);

    if (!weddingId) {
      this.fail("Wedding ID is required");
    }

    if (!Array.isArray(assignments) || assignments.length === 0) {
      this.fail("Assignments must be a non-empty array");
    }

    const version = `V${Date.now()}-${randomUUID().slice(0, 8)}`;
    const runId = randomUUID();

    await this.validateAssignments(weddingId, assignments);

    await assignmentRepository.createVersion(weddingId, version, {
      runId,
      guestCount: assignments.length,
    });

    try {
      const saveResult = await assignmentRepository.saveAssignments(
        weddingId,
        version,
        assignments,
      );

      const savedAssignments =
        await assignmentRepository.getAssignmentsByVersion(weddingId, version);

      if (
        saveResult.savedCount !== assignments.length ||
        savedAssignments.length !== assignments.length
      ) {
        throw new Error("Assignment persistence verification failed");
      }

      await assignmentRepository.completeVersion(
        weddingId,
        version,
        savedAssignments.length,
      );

      return {
        version,
        runId,
        status: "DRAFT",
        assignmentCount: savedAssignments.length,
        assignments: await this.formatAssignments(weddingId, savedAssignments),
      };
    } catch (error) {
      try {
        await assignmentRepository.failVersion(
          weddingId,
          version,
          error.message,
        );
      } catch (failureError) {
        console.error(
          "Could not mark assignment version as FAILED:",
          failureError,
        );
      }

      throw error;
    }
  }

  async validateAssignments(weddingId, assignments) {
    const guests = await guestRepository.getGuestsByWedding(weddingId);
    const tables = await tableRepository.getTablesByWedding(weddingId);

    const guestMap = new Map(guests.map((guest) => [guest.guestId, guest]));
    const tableMap = new Map(tables.map((table) => [table.tableId, table]));

    const assignedGuests = new Set();
    const tableOccupancy = new Map();

    for (const assignment of assignments) {
      const { guestId, tableId, seatNumber } = assignment;

      if (
        !guestId ||
        !tableId ||
        !Number.isInteger(seatNumber) ||
        seatNumber < 1
      ) {
        this.fail("Invalid assignment data");
      }

      if (!guestMap.has(guestId)) {
        this.fail("Guest does not exist");
      }

      const table = tableMap.get(tableId);

      if (!table) {
        this.fail("Selected table does not exist");
      }
      const guest = guestMap.get(guestId);

      if (
        guest.requiresAccessibleSeating === true &&
        table.accessible !== true
      ) {
        this.fail(
          `Guest ${guest.name} requires accessible seating. Please select an accessible table.`,
        );
      }

      if (assignedGuests.has(guestId)) {
        this.fail("A guest cannot have multiple assignments");
      }

      assignedGuests.add(guestId);

      if (seatNumber > table.capacity) {
        this.fail(
          `Seat number exceeds the capacity of Table ${table.tableNumber}`,
        );
      }

      if (!tableOccupancy.has(tableId)) {
        tableOccupancy.set(tableId, new Set());
      }

      const occupiedSeats = tableOccupancy.get(tableId);

      if (occupiedSeats.has(seatNumber)) {
        this.fail(
          `Seat ${seatNumber} is already occupied at Table ${table.tableNumber}`,
        );
      }

      occupiedSeats.add(seatNumber);
    }

    if (assignedGuests.size !== guests.length) {
      this.fail("Every guest must have exactly one assignment");
    }

    const constraints =
      await constraintRepository.getConstraintsByWedding(weddingId);

    for (const constraint of constraints) {
      if (constraint.priority !== "HARD") continue;

      if (constraint.constraintType === "MUST_SIT_TOGETHER") {
        const assignedTables = new Set(
          constraint.guestIds.map((guestId) => {
            const assignment = assignments.find((a) => a.guestId === guestId);
            return assignment?.tableId;
          }),
        );

        if (assignedTables.size > 1 || assignedTables.has(undefined)) {
          this.fail("MUST_SIT_TOGETHER constraint violated");
        }
      }

      if (constraint.constraintType === "CANNOT_SIT_TOGETHER") {
        const assignedTables = constraint.guestIds
          .map(
            (guestId) =>
              assignments.find((a) => a.guestId === guestId)?.tableId,
          )
          .filter(Boolean);

        if (new Set(assignedTables).size !== assignedTables.length) {
          this.fail("CANNOT_SIT_TOGETHER constraint violated");
        }
      }
    }

    return true;
  }

  async getAssignments(weddingId, version) {
    if (!version) {
      this.fail("Version is required");
    }

    const versionData = await assignmentRepository.getVersion(
      weddingId,
      version,
    );

    if (!versionData) {
      this.fail("Assignment version not found", 404);
    }

    const assignments = await assignmentRepository.getAssignmentsByVersion(
      weddingId,
      version,
    );

    return this.formatAssignments(weddingId, assignments);
  }

  async getActiveAssignments(weddingId) {
    if (!weddingId) {
      this.fail("Wedding ID is required");
    }

    const activeVersion =
      await assignmentRepository.getActiveVersion(weddingId);

    // No published seating arrangement yet.
    if (!activeVersion) {
      return {
        version: null,
        assignments: [],
        assignedCount: 0,
      };
    }

    const assignments = await this.getAssignments(weddingId, activeVersion);

    const assignedCount = assignments.reduce(
      (total, table) =>
        total + table.seats.filter((seat) => seat.guest !== null).length,
      0,
    );

    return {
      version: activeVersion,
      assignments,
      assignedCount,
    };
  }

  async moveGuest(
    weddingId,
    version,
    guestId,
    tableId,
    seatNumber,
    organizerId,
  ) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);

    const versionData = await assignmentRepository.getVersion(
      weddingId,
      version,
    );

    if (!versionData || versionData.status !== "DRAFT") {
      this.fail("Only draft assignments can be modified");
    }

    const assignments = await assignmentRepository.getAssignmentsByVersion(
      weddingId,
      version,
    );

    const existing = assignments.find((a) => a.guestId === guestId);

    if (!existing) {
      this.fail("Guest assignment not found", 404);
    }

    const updatedAssignments = assignments.map((assignment) =>
      assignment.guestId === guestId
        ? { ...assignment, tableId, seatNumber }
        : assignment,
    );

    await this.validateAssignments(weddingId, updatedAssignments);

    const updated = await assignmentRepository.moveGuest(
      weddingId,
      version,
      guestId,
      tableId,
      seatNumber,
    );

    return (await this.formatAssignments(weddingId, [updated]))[0];
  }

  // Get all published arrangements for a wedding.
  async getPublishedVersions(weddingId) {
    if (!weddingId) {
      this.fail("Wedding ID is required");
    }

    const versions = await assignmentRepository.getPublishedVersions(weddingId);

    const activeVersion =
      await assignmentRepository.getActiveVersion(weddingId);

    return {
      activeVersion,
      versions: versions.map((version) => ({
        version: version.version,
        status: version.status,
        guestCount: version.guestCount || version.assignmentCount || 0,
        publishedAt: version.publishedAt || null,
        createdAt: version.createdAt || null,
        lastRestoredAt: version.lastRestoredAt || null,
        isActive: version.version === activeVersion,
      })),
    };
  }

  // Restore a previously published arrangement.
  async restoreVersion(weddingId, version, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);
    if (!weddingId || !version) {
      this.fail("Wedding ID and version are required");
    }

    const versionData = await assignmentRepository.getVersion(
      weddingId,
      version,
    );

    if (!versionData) {
      this.fail("Assignment version not found", 404);
    }

    if (versionData.status !== "PUBLISHED") {
      this.fail("Only previously published arrangements can be restored");
    }

    const currentActiveVersion =
      await assignmentRepository.getActiveVersion(weddingId);

    if (currentActiveVersion === version) {
      this.fail("This arrangement is already active");
    }

    // Fetch the original assignment records.
    const assignments = await assignmentRepository.getAssignmentsByVersion(
      weddingId,
      version,
    );

    if (assignments.length === 0) {
      this.fail("This arrangement has no saved assignments");
    }

    // Validate against current guests, tables and hard constraints.
    await this.validateAssignments(weddingId, assignments);

    const restored = await assignmentRepository.restoreVersion(
      weddingId,
      version,
    );

    return {
      ...restored,
      assignmentCount: assignments.length,
      previousActiveVersion: currentActiveVersion,
    };
  }

  // Permanently delete an inactive published arrangement.
  async deletePublishedVersion(weddingId, version, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);
    if (!weddingId || !version) {
      this.fail("Wedding ID and version are required");
    }

    const versionData = await assignmentRepository.getVersion(
      weddingId,
      version,
    );

    if (!versionData) {
      this.fail("Assignment version not found", 404);
    }

    if (versionData.status !== "PUBLISHED") {
      this.fail("Only published arrangements can be deleted");
    }

    const activeVersion =
      await assignmentRepository.getActiveVersion(weddingId);

    if (activeVersion === version) {
      this.fail(
        "Cannot delete the active arrangement. Restore another version first.",
      );
    }

    const result = await assignmentRepository.deletePublishedVersion(
      weddingId,
      version,
    );

    return {
      ...result,
      message: "Published arrangement permanently deleted",
    };
  }

  async publishVersion(weddingId, version, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);
    const versionData = await assignmentRepository.getVersion(
      weddingId,
      version,
    );

    if (!versionData) {
      this.fail("Assignment version not found", 404);
    }

    if (versionData.status !== "DRAFT") {
      this.fail("Only draft versions can be published");
    }

    const assignments = await assignmentRepository.getAssignmentsByVersion(
      weddingId,
      version,
    );

    await this.validateAssignments(weddingId, assignments);

    return assignmentRepository.publishVersion(weddingId, version);
  }
}

export default new AssignmentService();
