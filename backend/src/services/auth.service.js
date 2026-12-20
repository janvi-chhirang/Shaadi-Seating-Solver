
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID, randomBytes, createHash } from "crypto";

import authRepository from "../repositories/auth.repository.js";
import { sendPasswordResetEmail } from "../utils/email.js";

class AuthService {
  generateToken(organizer) {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
      {
        organizerId: organizer.organizerId,
        email: organizer.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
      }
    );
  }

  async register({ name, email, password }) {
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      throw Object.assign(
        new Error("Name, email and password are required"),
        { statusCode: 400 }
      );
    }

    if (password.length < 8) {
      throw Object.assign(
        new Error("Password must contain at least 8 characters"),
        { statusCode: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await authRepository.getOrganizerByEmail(
      normalizedEmail
    );

    if (existing) {
      throw Object.assign(new Error("Email already registered"), {
        statusCode: 409,
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const organizer = {
      organizerId: randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await authRepository.createOrganizer(organizer);
    } catch (error) {
      if (error.name === "ConditionalCheckFailedException") {
        throw Object.assign(new Error("Email already registered"), {
          statusCode: 409,
        });
      }
      throw error;
    }

    return {
      organizer: {
        organizerId: organizer.organizerId,
        name: organizer.name,
        email: organizer.email,
      },
      token: this.generateToken(organizer),
    };
  }

  async login({ email, password }) {
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      throw Object.assign(
        new Error("Email and password are required"),
        { statusCode: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const organizer = await authRepository.getOrganizerByEmail(
      normalizedEmail
    );

    // Do not reveal whether an account exists.
    if (
      !organizer ||
      typeof organizer.passwordHash !== "string" ||
      !organizer.passwordHash
    ) {
      throw Object.assign(
        new Error("Invalid email or password"),
        { statusCode: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      organizer.passwordHash
    );

    if (!isPasswordValid) {
      throw Object.assign(
        new Error("Invalid email or password"),
        { statusCode: 401 }
      );
    }

    return {
      organizer: {
        organizerId: organizer.organizerId,
        name: organizer.name,
        email: organizer.email,
      },
      token: this.generateToken(organizer),
    };
  }

  async forgotPassword({ email }) {
    if (typeof email !== "string" || !email.trim()) {
      throw Object.assign(new Error("Email is required"), {
        statusCode: 400,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const organizer = await authRepository.getOrganizerByEmail(
      normalizedEmail
    );

    if (!organizer) {
      return {
        message:
          "If an account exists with this email, a password reset link has been sent.",
      };
    }

    const rawToken = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;

    await authRepository.savePasswordResetToken(
      normalizedEmail,
      tokenHash,
      expiresAt
    );

    const frontendUrl = process.env.FRONTEND_URL;

    if (
      !frontendUrl ||
      !process.env.SMTP_EMAIL ||
      !process.env.SMTP_PASSWORD
    ) {
      throw new Error("Email configuration is missing");
    }

    const resetLink = new URL("/reset-password", frontendUrl);
    resetLink.searchParams.set("email", normalizedEmail);
    resetLink.searchParams.set("token", rawToken);

    await sendPasswordResetEmail(
      normalizedEmail,
      resetLink.toString()
    );

    return {
      message:
        "If an account exists with this email, a password reset link has been sent.",
    };
  }

  async resetPassword({ email, token, newPassword }) {
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof token !== "string" ||
      !token ||
      typeof newPassword !== "string" ||
      !newPassword
    ) {
      throw Object.assign(
        new Error("Email, token and new password are required"),
        { statusCode: 400 }
      );
    }

    if (newPassword.length < 8) {
      throw Object.assign(
        new Error("Password must contain at least 8 characters"),
        { statusCode: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const passwordHash = await bcrypt.hash(newPassword, 12);

    try {
      await authRepository.resetOrganizerPassword(
        normalizedEmail,
        tokenHash,
        passwordHash
      );
    } catch (error) {
      if (
        error.name === "ConditionalCheckFailedException" ||
        error.name === "ValidationException"
      ) {
        throw Object.assign(
          new Error("Invalid or expired password reset link"),
          { statusCode: 400 }
        );
      }

      throw error;
    }

    return {
      message:
        "Password reset successful. Please log in with your new password.",
    };
  }
}

export default new AuthService();
