import weddingService from "../services/wedding.service.js";

class WeddingController {
  async createWedding(req, res, next) {
    try {
      const wedding = await weddingService.createWedding(
        req.body,
        req.organizerId,
      );

      res.status(201).json({
        success: true,
        message: "Wedding created successfully",
        data: wedding,
      });
    } catch (error) {
      next(error);
    }
  }

  async getWeddings(req, res, next) {
    try {
      const weddings = await weddingService.getWeddingsByOrganizer(
        req.organizerId,
      );

      res.status(200).json({
        success: true,
        count: weddings.length,
        data: weddings,
      });
    } catch (error) {
      next(error);
    }
  }

  async getWedding(req, res, next) {
    try {
      const wedding = await weddingService.getWedding(
        req.params.weddingId,
        req.organizerId,
      );

      res.status(200).json({
        success: true,
        data: wedding,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateWedding(req, res, next) {
    try {
      const wedding = await weddingService.updateWedding(
        req.params.weddingId,
        req.body,
        req.organizerId,
      );

      res.status(200).json({
        success: true,
        message: "Wedding updated successfully",
        data: wedding,
      });
    } catch (error) {
      next(error);
    }
  }

  async archiveWedding(req, res, next) {
    try {
      const wedding = await weddingService.archiveWedding(
        req.params.weddingId,
        req.organizerId,
      );

      res.status(200).json({
        success: true,
        message: "Wedding archived successfully",
        data: wedding,
      });
    } catch (error) {
      next(error);
    }
  }

  async restoreWedding(req, res, next) {
    try {
      const wedding = await weddingService.restoreWedding(
        req.params.weddingId,
        req.organizerId,
      );

      res.status(200).json({
        success: true,
        message: "Wedding restored successfully",
        data: wedding,
      });
    } catch (error) {
      next(error);
    }
  }

  async getArchivedWeddings(req, res, next) {
    try {
      const weddings = await weddingService.getArchivedWeddingsByOrganizer(
        req.organizerId,
      );

      res.status(200).json({
        success: true,
        count: weddings.length,
        data: weddings,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new WeddingController();
