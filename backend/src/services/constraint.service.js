
import { randomUUID } from "crypto";

import constraintRepository from "../repositories/constraint.repository.js";
import guestRepository from "../repositories/guest.repository.js";
import tableRepository from "../repositories/table.repository.js";
import weddingService from "./wedding.service.js";

const CONSTRAINT_TYPES = [
  "MUST_SIT_TOGETHER",
  "CANNOT_SIT_TOGETHER",
  "PREFERRED_ZONE",
  "PREFERRED_TABLE",
];

const PRIORITIES = ["HARD", "SOFT"];

class ConstraintService {
  fail(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
  }

  validateConstraint(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      this.fail("Invalid constraint data");
    }

    const allowedFields = [
      "constraintType",
      "guestIds",
      "priority",
      "zone",
      "tableId",
      "description",
    ];

    for (const key of Object.keys(data)) {
      if (!allowedFields.includes(key)) {
        this.fail(`Unsupported field: ${key}`);
      }
    }

    if (!CONSTRAINT_TYPES.includes(data.constraintType)) {
      this.fail("Invalid constraint type");
    }

    if (
      !Array.isArray(data.guestIds) ||
      data.guestIds.length === 0 ||
      data.guestIds.some((id) => typeof id !== "string" || !id.trim())
    ) {
      this.fail("guestIds must be a non-empty array of guest IDs");
    }

    if (new Set(data.guestIds).size !== data.guestIds.length) {
      this.fail("Duplicate guest IDs are not allowed");
    }

    if (
      ["MUST_SIT_TOGETHER", "CANNOT_SIT_TOGETHER"].includes(
        data.constraintType,
      ) &&
      data.guestIds.length < 2
    ) {
      this.fail("This constraint requires at least two guests");
    }

    const defaultPriority = [
      "MUST_SIT_TOGETHER",
      "CANNOT_SIT_TOGETHER",
    ].includes(data.constraintType)
      ? "HARD"
      : "SOFT";

    const priority = data.priority ?? defaultPriority;

    if (!PRIORITIES.includes(priority)) {
      this.fail("Priority must be HARD or SOFT");
    }

    if (
      data.constraintType === "PREFERRED_ZONE" &&
      (typeof data.zone !== "string" || !data.zone.trim())
    ) {
      this.fail("A valid zone is required for PREFERRED_ZONE");
    }

    if (
      data.constraintType === "PREFERRED_TABLE" &&
      (typeof data.tableId !== "string" || !data.tableId.trim())
    ) {
      this.fail("A valid tableId is required for PREFERRED_TABLE");
    }

    if (data.constraintType !== "PREFERRED_ZONE" && data.zone !== undefined) {
      this.fail("Zone is only allowed for PREFERRED_ZONE constraints");
    }

    if (
      data.constraintType !== "PREFERRED_TABLE" &&
      data.tableId !== undefined
    ) {
      this.fail("tableId is only allowed for PREFERRED_TABLE constraints");
    }

    if (
      data.description !== undefined &&
      typeof data.description !== "string"
    ) {
      this.fail("Description must be a string");
    }

    return {
      ...data,
      guestIds: [...data.guestIds],
      priority,
      description: data.description?.trim() || "",
    };
  }

  async validateReferences(weddingId, data) {
    for (const guestId of data.guestIds) {
      const guest = await guestRepository.getGuest(weddingId, guestId);

      if (!guest) {
        this.fail(`Guest ${guestId} does not exist`, 404);
      }
    }

    if (data.constraintType === "PREFERRED_TABLE") {
      const table = await tableRepository.getTable(weddingId, data.tableId);

      if (!table) {
        this.fail("Preferred table does not exist", 404);
      }
    }
  }

  async checkDuplicateConstraint(weddingId, data, excludeId = null) {
    const existingConstraints =
      await constraintRepository.getConstraintsByWedding(weddingId);

    const normalizedGuestIds = [...data.guestIds].sort();

    const duplicate = existingConstraints.find((constraint) => {
      if (constraint.constraintId === excludeId) return false;

      const sameGuests =
        JSON.stringify([...constraint.guestIds].sort()) ===
        JSON.stringify(normalizedGuestIds);

      if (!sameGuests || constraint.constraintType !== data.constraintType) {
        return false;
      }

      if (
        data.constraintType === "PREFERRED_ZONE" &&
        constraint.zone !== data.zone
      ) {
        return false;
      }

      if (
        data.constraintType === "PREFERRED_TABLE" &&
        constraint.tableId !== data.tableId
      ) {
        return false;
      }

      return true;
    });

    if (duplicate) {
      this.fail("This constraint already exists", 409);
    }
  }

  async checkContradictoryConstraint(weddingId, data, excludeId = null) {
    if (
      !["MUST_SIT_TOGETHER", "CANNOT_SIT_TOGETHER"].includes(
        data.constraintType,
      ) ||
      data.priority !== "HARD"
    ) {
      return;
    }

    const existingConstraints =
      await constraintRepository.getConstraintsByWedding(weddingId);

    const normalizedGuestIds = [...data.guestIds].sort();

    const oppositeType =
      data.constraintType === "MUST_SIT_TOGETHER"
        ? "CANNOT_SIT_TOGETHER"
        : "MUST_SIT_TOGETHER";

    const contradiction = existingConstraints.find((constraint) => {
      if (constraint.constraintId === excludeId) return false;

      if (
        constraint.constraintType !== oppositeType ||
        constraint.priority !== "HARD"
      ) {
        return false;
      }

      return (
        JSON.stringify([...constraint.guestIds].sort()) ===
        JSON.stringify(normalizedGuestIds)
      );
    });

    if (contradiction) {
      this.fail("This constraint contradicts an existing hard constraint", 409);
    }
  }

  // Create constraint
  async createConstraint(weddingId, requestData, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);

    if (!weddingId || typeof weddingId !== "string") {
      this.fail("Invalid wedding ID");
    }

    const data = this.validateConstraint(requestData);

    await this.validateReferences(weddingId, data);
    await this.checkDuplicateConstraint(weddingId, data);
    await this.checkContradictoryConstraint(weddingId, data);

    const constraint = {
      weddingId,
      constraintId: randomUUID(),
      ...data,
    };

    return constraintRepository.createConstraint(constraint);
  }

  // Get all constraints
  async getConstraints(weddingId) {
    return constraintRepository.getConstraintsByWedding(weddingId);
  }

  // Get one constraint
  async getConstraint(weddingId, constraintId) {
    const constraint = await constraintRepository.getConstraint(
      weddingId,
      constraintId,
    );

    if (!constraint) {
      this.fail("Constraint not found", 404);
    }

    return constraint;
  }

  // Update constraint
  async updateConstraint(weddingId, constraintId, updates, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);

    const existing = await this.getConstraint(weddingId, constraintId);

    if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
      this.fail("Valid update data is required");
    }

    if (Object.keys(updates).length === 0) {
      this.fail("At least one field is required for update");
    }

    const { constraintType, guestIds, priority, zone, tableId, description } =
      existing;

    const currentData = {
      constraintType,
      guestIds,
      priority,
      ...(zone !== undefined && { zone }),
      ...(tableId !== undefined && { tableId }),
      description,
    };

    const data = this.validateConstraint({
      ...currentData,
      ...updates,
    });

    await this.validateReferences(weddingId, data);
    await this.checkDuplicateConstraint(weddingId, data, constraintId);
    await this.checkContradictoryConstraint(weddingId, data, constraintId);

    const allowedFields = [
      "guestIds",
      "priority",
      "zone",
      "tableId",
      "description",
    ];

    const filteredUpdates = {};

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        filteredUpdates[field] = data[field];
      }
    }

    return constraintRepository.updateConstraint(
      weddingId,
      constraintId,
      filteredUpdates,
    );
  }

  // Delete constraint
  async deleteConstraint(weddingId, constraintId, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);

    const deleted = await constraintRepository.deleteConstraint(
      weddingId,
      constraintId,
    );

    if (!deleted) {
      this.fail("Constraint not found", 404);
    }

    return deleted;
  }
}

export default new ConstraintService();
