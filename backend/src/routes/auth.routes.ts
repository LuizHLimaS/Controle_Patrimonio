import { Router } from "express";
import {
  login,
  logout,
  me
} from "../controllers/auth.controller.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";

export const authRoutes = Router();

authRoutes.post('/login', login);
authRoutes.post('/logout', requireAdmin, logout);
authRoutes.get('/me', requireAdmin, me);
