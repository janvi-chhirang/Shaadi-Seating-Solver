
import guestService from "../services/guest.service.js";

class GuestController {
  // POST: Register a guest
  async createGuest(req, res, next) {
    try {
      const { weddingId } = req.params;

      const guest = await guestService.createGuest(
        weddingId,
        req.body,
        req.organizerId
      );

      return res.status(201).json({
        success: true,
        message: "Guest registered successfully",
        data: guest,
      });
    } catch (error) {
      next(error);
    }
  }

  async getGuestsByWedding(req, res, next) {
    try {
      const { weddingId } = req.params;

      const guests = await guestService.getGuestsByWedding(weddingId);

      return res.status(200).json({
        success: true,
        count: guests.length,
        data: guests,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET: Fetch one guest
  async getGuest(req, res, next) {
    try {
      const { weddingId, guestId } = req.params;

      const guest = await guestService.getGuest(weddingId, guestId);

      return res.status(200).json({
        success: true,
        data: guest,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET: Fetch guests of a family
  async getGuestsByFamily(req, res, next) {
    try {
      const { weddingId, familyId } = req.params;

      const guests = await guestService.getGuestsByFamily(
        weddingId,
        familyId
      );

      return res.status(200).json({
        success: true,
        count: guests.length,
        data: guests,
      });
    } catch (error) {
      next(error);
    }
  }

  // PUT: Update guest details
  async updateGuest(req, res, next) {
    try {
      const { weddingId, guestId } = req.params;

      const guest = await guestService.updateGuest(
        weddingId,
        guestId,
        req.body,
        req.organizerId
      );

      return res.status(200).json({
        success: true,
        message: "Guest updated successfully",
        data: guest,
      });
    } catch (error) {
      next(error);
    }
  }

  // DELETE: Remove a guest
  async deleteGuest(req, res, next) {
    try {
      const { weddingId, guestId } = req.params;

      const deletedGuest = await guestService.deleteGuest(
        weddingId,
        guestId,
        req.organizerId
      );

      return res.status(200).json({
        success: true,
        message: "Guest deleted successfully",
        data: deletedGuest,
      });
    } catch (error) {
      next(error);
    }
  }

  // POST: Bulk register guests
  async bulkCreateGuests(req, res, next) {
    try {
      const { weddingId } = req.params;
      const { guests, importId } = req.body;

      const result = await guestService.bulkCreateGuests(
        weddingId,
        guests,
        importId,
        req.organizerId
      );

      return res.status(200).json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new GuestController();
