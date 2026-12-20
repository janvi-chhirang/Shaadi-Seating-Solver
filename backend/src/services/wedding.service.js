import { randomUUID } from "crypto";
import weddingRepository from "../repositories/wedding.repository.js";

const getTodayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const validateWeddingDate = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

class WeddingService {
  async createWedding(data, organizerId) {
    const { weddingName, weddingDate, venue, location } = data;

    if (
      typeof weddingName !== "string" ||
      !weddingName.trim() ||
      weddingName.trim().length > 100
    ) {
      const error = new Error(
        "Valid wedding name is required (maximum 100 characters)",
      );
      error.statusCode = 400;
      throw error;
    }

    if (!validateWeddingDate(weddingDate)) {
      const error = new Error("A valid wedding date is required (YYYY-MM-DD)");
      error.statusCode = 400;
      throw error;
    }

    if (typeof location !== "string" || !location.trim()) {
      const error = new Error("Wedding location is required");
      error.statusCode = 400;
      throw error;
    }

    if (venue !== undefined && venue !== null && typeof venue !== "string") {
      const error = new Error("Venue must be a string");
      error.statusCode = 400;
      throw error;
    }

    const now = new Date().toISOString();

    const wedding = {
      weddingId: randomUUID(),
      organizerId,
      weddingName: weddingName.trim(),
      weddingDate,
      venue: venue?.trim() || null,
      location: location.trim(),
      status: "PLANNING",
      createdAt: now,
      updatedAt: now,
    };

    return await weddingRepository.createWedding(wedding);
  }

  async getWedding(weddingId, organizerId) {
    const wedding = await weddingRepository.getWedding(weddingId);

    if (!wedding || wedding.organizerId !== organizerId || wedding.deletedAt) {
      const error = new Error("Wedding not found");
      error.statusCode = 404;
      throw error;
    }

    return wedding;
  }

  // Reusable check for all wedding modification operations.
  async assertWeddingEditable(weddingId, organizerId) {
    const wedding = await this.getWedding(weddingId, organizerId);
    const today = getTodayInIndia();

    if (wedding.weddingDate < today) {
      const error = new Error(
        "This wedding is in the past and is now read-only. Viewing and reporting are still available.",
      );
      error.statusCode = 403;
      throw error;
    }

    return wedding;
  }

  async getWeddingsByOrganizer(organizerId) {
    const weddings =
      await weddingRepository.getWeddingsByOrganizer(organizerId);

    return weddings.filter((wedding) => !wedding.deletedAt);
  }

  async updateWedding(weddingId, data, organizerId) {
    await this.assertWeddingEditable(weddingId, organizerId);

    const allowedFields = ["weddingName", "weddingDate", "venue", "location"];

    const updates = {};

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updates[field] = data[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      const error = new Error("No valid fields provided for update");
      error.statusCode = 400;
      throw error;
    }

    if (updates.weddingName !== undefined) {
      if (
        typeof updates.weddingName !== "string" ||
        !updates.weddingName.trim() ||
        updates.weddingName.trim().length > 100
      ) {
        const error = new Error("Invalid wedding name");
        error.statusCode = 400;
        throw error;
      }

      updates.weddingName = updates.weddingName.trim();
    }

    if (
      updates.weddingDate !== undefined &&
      !validateWeddingDate(updates.weddingDate)
    ) {
      const error = new Error("A valid wedding date is required (YYYY-MM-DD)");
      error.statusCode = 400;
      throw error;
    }

    if (updates.venue !== undefined) {
      if (updates.venue !== null && typeof updates.venue !== "string") {
        const error = new Error("Venue must be a string");
        error.statusCode = 400;
        throw error;
      }

      updates.venue = updates.venue?.trim() || null;
    }

    if (updates.location !== undefined) {
      if (typeof updates.location !== "string" || !updates.location.trim()) {
        const error = new Error("Wedding location is required");
        error.statusCode = 400;
        throw error;
      }

      updates.location = updates.location.trim();
    }

    updates.updatedAt = new Date().toISOString();

    return await weddingRepository.updateWedding(weddingId, updates);
  }

  async archiveWedding(weddingId, organizerId) {
    await this.getWedding(weddingId, organizerId);

    // Archiving is allowed for both upcoming and past weddings.
    return await weddingRepository.archiveWedding(weddingId, organizerId);
  }

  async restoreWedding(weddingId, organizerId) {
    // Verify that the wedding exists and belongs to this organiser.
    const wedding = await weddingRepository.getWedding(weddingId);

    if (!wedding || wedding.organizerId !== organizerId || !wedding.deletedAt) {
      const error = new Error("Archived wedding not found");
      error.statusCode = 404;
      throw error;
    }

    return await weddingRepository.restoreWedding(weddingId, organizerId);
  }


async getArchivedWeddingsByOrganizer(organizerId) {
  return await weddingRepository.getArchivedWeddingsByOrganizer(
    organizerId
  );
}

}

export default new WeddingService();
