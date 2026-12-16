
import { Router } from "express";
import { requireAdmin } from "../../../backend/src/middlewares/auth.middleware.js";
import { index } from "../controllers/dashboard.controller.js";

export const dashboardRoutes = Router();

dashboardRoutes.get("/", requireAdmin, index);
