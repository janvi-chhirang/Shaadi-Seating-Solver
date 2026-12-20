
import express from "express";
import authController from "../controllers/auth.controller.js";

const router = express.Router();

router.post("/register", (req, res, next) =>
  authController.register(req, res, next)
);

router.post("/login", (req, res, next) =>
  authController.login(req, res, next)
);

router.post("/forgot-password", (req, res, next) =>
  authController.forgotPassword(req, res, next)
);

router.post("/reset-password", (req, res, next) =>
  authController.resetPassword(req, res, next)
);

export default router;

