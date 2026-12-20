
import assignmentService from "../services/assignment.service.js";

class AssignmentController {
  async createDraft(req, res, next) {
    try {
      const result = await assignmentService.createDraft(
        req.params.weddingId,
        req.body.assignments,
        req.organizerId
      );

      res.status(201).json({
        success: true,
        message: "Draft assignment created successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAssignments(req, res, next) {
    try {
      const result = await assignmentService.getAssignments(
        req.params.weddingId,
        req.params.version
      );

      res.status(200).json({
        success: true,
        message: "Assignments fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async moveGuest(req, res, next) {
    try {
      const { tableId, seatNumber } = req.body;

      const result = await assignmentService.moveGuest(
        req.params.weddingId,
        req.params.version,
        req.params.guestId,
        tableId,
        seatNumber,
        req.organizerId
      );

      res.status(200).json({
        success: true,
        message: "Guest assignment updated successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async publishVersion(req, res, next) {
    try {
      const result = await assignmentService.publishVersion(
        req.params.weddingId,
        req.params.version,
        req.organizerId
      );

      res.status(200).json({
        success: true,
        message: "Assignment version published successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getActiveAssignments(req, res, next) {
    try {
      const result = await assignmentService.getActiveAssignments(
        req.params.weddingId
      );

      res.status(200).json({
        success: true,
        message: "Active assignments fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getPublishedVersions(req, res, next) {
    try {
      const result = await assignmentService.getPublishedVersions(
        req.params.weddingId
      );

      res.status(200).json({
        success: true,
        message: "Published arrangements retrieved successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async restoreVersion(req, res, next) {
    try {
      const result = await assignmentService.restoreVersion(
        req.params.weddingId,
        req.params.version,
        req.organizerId
      );

      res.status(200).json({
        success: true,
        message: "Published arrangement restored successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async deletePublishedVersion(req, res, next) {
    try {
      const result = await assignmentService.deletePublishedVersion(
        req.params.weddingId,
        req.params.version,
        req.organizerId
      );

      res.status(200).json({
        success: true,
        message: "Published arrangement deleted successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new AssignmentController();
