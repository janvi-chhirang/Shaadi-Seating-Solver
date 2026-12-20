
import { randomUUID, createHash } from "crypto";

import guestRepository from "../repositories/guest.repository.js";
import importRepository from "../repositories/import.repository.js";
import weddingService from "./wedding.service.js";

class GuestService {
  // Register a new guest
  async createGuest(weddingId, guestData, organizerId) {
    if (!weddingId || typeof weddingId !== "string") {
      throw new Error("Wedding ID is required");
    }

    await weddingService.assertWeddingEditable(weddingId, organizerId);

    if (
      !guestData ||
      typeof guestData !== "object" ||
      Array.isArray(guestData)
    ) {
      throw new Error("Guest details are required");
    }

    const {
      name,
      familyId,
      email,
      phone,
      requiresAccessibleSeating = false,
    } = guestData;

    if (typeof name !== "string" || !name.trim()) {
      throw new Error("Guest name is required");
    }

    if (typeof familyId !== "string" || !familyId.trim()) {
      throw new Error("Family ID is required");
    }

    if (email != null && typeof email !== "string") {
      throw new Error("Invalid email");
    }

    if (phone != null && typeof phone !== "string") {
      throw new Error("Invalid phone");
    }

    if (typeof requiresAccessibleSeating !== "boolean") {
      throw new Error("requiresAccessibleSeating must be a boolean");
    }

    const guest = {
      weddingId,
      guestId: randomUUID(),
      name: name.trim(),
      familyId: familyId.trim(),
      email: email?.trim() || null,
      phone: phone?.trim() || null,
      requiresAccessibleSeating,
    };

    return guestRepository.createGuest(guest);
  }

  // Get all guests of a wedding
  async getGuestsByWedding(weddingId) {
    if (!weddingId) {
      throw new Error("Wedding ID is required");
    }

    return guestRepository.getGuestsByWedding(weddingId);
  }

  // Get one guest
  async getGuest(weddingId, guestId) {
    if (!weddingId || !guestId) {
      throw new Error("Wedding ID and Guest ID are required");
    }

    const guest = await guestRepository.getGuest(weddingId, guestId);

    if (!guest) {
      const error = new Error("Guest not found");
      error.statusCode = 404;
      throw error;
    }

    return guest;
  }

  // Get guests belonging to a family
  async getGuestsByFamily(weddingId, familyId) {
    if (!weddingId || !familyId) {
      throw new Error("Wedding ID and Family ID are required");
    }

    return guestRepository.getGuestsByFamily(weddingId, familyId);
  }

  // Update guest
  async updateGuest(weddingId, guestId, updates, organizerId) {
    if (!weddingId || !guestId) {
      throw new Error("Wedding ID and Guest ID are required");
    }

    await weddingService.assertWeddingEditable(weddingId, organizerId);

    if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
      throw new Error("Valid update data is required");
    }

    const allowedFields = [
      "name",
      "email",
      "phone",
      "familyId",
      "requiresAccessibleSeating",
    ];

    const filteredUpdates = {};

    for (const field of allowedFields) {
      if (!Object.hasOwn(updates, field)) {
        continue;
      }

      const value = updates[field];

      // Accessibility must be a boolean
      if (field === "requiresAccessibleSeating") {
        if (typeof value !== "boolean") {
          throw new Error("requiresAccessibleSeating must be a boolean");
        }

        filteredUpdates[field] = value;
        continue;
      }

      // Email and phone are optional
      if (field === "email" || field === "phone") {
        if (value === null || value === "") {
          filteredUpdates[field] = null;
          continue;
        }

        if (typeof value !== "string") {
          throw new Error(`${field} must be a string`);
        }

        filteredUpdates[field] = value.trim() || null;
        continue;
      }

      // Name and familyId must be non-empty strings
      if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${field} must be a non-empty string`);
      }

      filteredUpdates[field] = value.trim();
    }

    if (Object.keys(filteredUpdates).length === 0) {
      throw new Error("No valid fields provided for update");
    }

    return guestRepository.updateGuest(
      weddingId,
      guestId,
      filteredUpdates
    );
  }

  // Delete guest and remove their assignments from every version
  async deleteGuest(weddingId, guestId, organizerId) {
    await weddingService.assertWeddingEditable(weddingId, organizerId);

    if (!weddingId || !guestId) {
      throw new Error("Wedding ID and Guest ID are required");
    }

    const guest = await guestRepository.getGuest(weddingId, guestId);

    if (!guest) {
      const error = new Error("Guest not found");
      error.statusCode = 404;
      throw error;
    }

    const assignmentCleanup =
      await guestRepository.deleteGuestAssignments(
        weddingId,
        guestId
      );

    await guestRepository.deleteGuest(weddingId, guestId);

    return {
      guestId,
      guestName: guest.name,
      deleted: true,
      deletedAssignments: assignmentCleanup.deletedCount,
      affectedVersions: assignmentCleanup.affectedVersions,
      message:
        "Guest and all associated seating assignments deleted successfully",
    };
  }

  // Bulk register guests with import tracking and retry protection
  async bulkCreateGuests(weddingId, guests, importId, organizerId) {
    if (!weddingId || typeof weddingId !== "string") {
      throw new Error("Valid weddingId is required");
    }

    await weddingService.assertWeddingEditable(weddingId, organizerId);

    if (!Array.isArray(guests) || guests.length === 0) {
      throw new Error("Guests must be a non-empty array");
    }

    if (guests.length > 400) {
      throw new Error("Maximum 400 guests allowed per import");
    }

    if (
      typeof importId !== "string" ||
      importId.trim().length === 0 ||
      importId.trim().length > 100 ||
      importId.includes("#")
    ) {
      throw new Error("A valid importId is required");
    }

    importId = importId.trim();

    // Normalize and validate guest records
    const normalizedGuests = guests.map((guest, index) => {
      if (!guest || typeof guest !== "object" || Array.isArray(guest)) {
        throw new Error(`Invalid guest at row ${index + 1}`);
      }

      if (typeof guest.name !== "string" || !guest.name.trim()) {
        throw new Error(`Guest name is required at row ${index + 1}`);
      }

      if (typeof guest.familyId !== "string" || !guest.familyId.trim()) {
        throw new Error(`Family ID is required at row ${index + 1}`);
      }

      if (guest.email != null && typeof guest.email !== "string") {
        throw new Error(`Invalid email at row ${index + 1}`);
      }

      if (guest.phone != null && typeof guest.phone !== "string") {
        throw new Error(`Invalid phone at row ${index + 1}`);
      }

      if (
        guest.requiresAccessibleSeating !== undefined &&
        typeof guest.requiresAccessibleSeating !== "boolean"
      ) {
        throw new Error(
          `requiresAccessibleSeating must be a boolean at row ${index + 1}`
        );
      }

      return {
        weddingId,
        name: guest.name.trim(),
        familyId: guest.familyId.trim(),
        requiresAccessibleSeating:
          guest.requiresAccessibleSeating ?? false,
        ...(guest.email != null && {
          email: guest.email.trim() || null,
        }),
        ...(guest.phone != null && {
          phone: guest.phone.trim() || null,
        }),
        guestId: createHash("sha256")
          .update(`${weddingId}:${importId}:${index}`)
          .digest("hex")
          .slice(0, 32),
      };
    });

    // Calculate request hash
    const hashPayload = normalizedGuests.map(
      ({ guestId, ...guest }) => guest
    );

    const requestHash = createHash("sha256")
      .update(JSON.stringify(hashPayload))
      .digest("hex");

    // Find existing import
    let importRecord = await importRepository.getImportRecord(
      weddingId,
      importId
    );

    if (importRecord) {
      if (importRecord.requestHash !== requestHash) {
        const error = new Error(
          "This importId was already used with different guest data"
        );
        error.statusCode = 409;
        throw error;
      }

      if (importRecord.status === "COMPLETED") {
        return {
          importId,
          status: "COMPLETED",
          createdCount: importRecord.createdCount || 0,
          skippedCount: importRecord.skippedCount || 0,
          totalGuests: importRecord.totalGuests,
          message: "This import has already been completed",
        };
      }
    } else {
      try {
        importRecord = await importRepository.createImportRecord(
          weddingId,
          importId,
          normalizedGuests.length,
          requestHash
        );
      } catch (error) {
        importRecord = await importRepository.getImportRecord(
          weddingId,
          importId
        );

        if (!importRecord) {
          throw error;
        }

        if (importRecord.requestHash !== requestHash) {
          const conflict = new Error(
            "This importId was already used with different guest data"
          );
          conflict.statusCode = 409;
          throw conflict;
        }
      }
    }

    // Insert guest records
    const result = await guestRepository.bulkCreateGuests(
      normalizedGuests,
      importId
    );

    // Mark import as completed
    const completedImport = await importRepository.completeImport(
      weddingId,
      importId,
      result.createdCount,
      result.skippedCount
    );

    return {
      importId,
      status: completedImport.status,
      createdCount: result.createdCount,
      skippedCount: result.skippedCount,
      totalGuests: normalizedGuests.length,
      message: "Bulk guest import completed successfully",
    };
  }
}

export default new GuestService();
