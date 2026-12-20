
import constraintService from "../services/constraint.service.js";

class ConstraintController {
  async createConstraint(req, res, next) {
    try {
      const { weddingId } = req.params;

      const constraint = await constraintService.createConstraint(
        weddingId,
        req.body,
        req.organizerId
      );

      res.status(201).json({
        success: true,
        message: "Constraint created successfully",
        data: constraint,
      });
    } catch (error) {
      next(error);
    }
  }

  async getConstraints(req, res, next) {
    try {
      const { weddingId } = req.params;

      const constraints = await constraintService.getConstraints(weddingId);

      res.status(200).json({
        success: true,
        count: constraints.length,
        data: constraints,
      });
    } catch (error) {
      next(error);
    }
  }

  async getConstraint(req, res, next) {
    try {
      const { weddingId, constraintId } = req.params;

      const constraint = await constraintService.getConstraint(
        weddingId,
        constraintId
      );

      res.status(200).json({
        success: true,
        data: constraint,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateConstraint(req, res, next) {
    try {
      const { weddingId, constraintId } = req.params;

      const constraint = await constraintService.updateConstraint(
        weddingId,
        constraintId,
        req.body,
        req.organizerId
      );

      res.status(200).json({
        success: true,
        message: "Constraint updated successfully",
        data: constraint,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteConstraint(req, res, next) {
    try {
      const { weddingId, constraintId } = req.params;

      const constraint = await constraintService.deleteConstraint(
        weddingId,
        constraintId,
        req.organizerId
      );

      res.status(200).json({
        success: true,
        message: "Constraint deleted successfully",
        data: constraint,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new ConstraintController();
