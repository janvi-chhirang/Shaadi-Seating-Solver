
import optimizationService from "../services/optimization.service.js";

class OptimizationController {
  async optimizeWedding(req, res, next) {
    try {
      const result = await optimizationService.optimizeWedding(
        req.params.weddingId,
        req.organizerId
      );

      res.status(201).json({
        success: true,
        message: "Seating optimized successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new OptimizationController();
