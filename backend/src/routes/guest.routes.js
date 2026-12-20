
import { Router } from "express";
import guestController from "../controllers/guest.controller.js";

const router = Router();

// Register a guest
router.post(
  "/:weddingId/guests",
  guestController.createGuest
);

// Bulk register guests
router.post(
  "/:weddingId/guests/bulk",
  guestController.bulkCreateGuests
);

// Get all guests of a wedding
router.get(
  "/:weddingId/guests",
  guestController.getGuestsByWedding
);

// Get one guest
router.get(
  "/:weddingId/guests/:guestId",
  guestController.getGuest
);

// Get guests of a particular family
router.get(
  "/:weddingId/families/:familyId/guests",
  guestController.getGuestsByFamily
);

// Update guest
router.put(
  "/:weddingId/guests/:guestId",
  guestController.updateGuest
);

// Delete guest
router.delete(
  "/:weddingId/guests/:guestId",
  guestController.deleteGuest
);

export default router;
