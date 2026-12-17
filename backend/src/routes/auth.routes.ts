import { Router } from "express";
import {
  changePassword,
  login,
  logout,
  me,
  testEmail
} from "../controllers/auth.controller.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";
import {
  forgotPassword,
  verifyResetToken,
  resetPassword,
} from "../controllers/passwordReset.controller.js";

export const authRoutes = Router();

authRoutes.post('/login', login);
authRoutes.post('/logout', requireAdmin, logout);
authRoutes.get('/me', requireAdmin, me);
authRoutes.put("/change-password", requireAdmin, changePassword);
authRoutes.post("/forgot-password", forgotPassword);
authRoutes.post("/verify-reset-token", verifyResetToken);
authRoutes.post("/reset-password", resetPassword);