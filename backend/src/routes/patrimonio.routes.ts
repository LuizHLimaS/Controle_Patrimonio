
import { Router } from "express";
import { store } from "../controllers/patrimonio.controller.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";

export const patrimonioRoutes = Router();

patrimonioRoutes.post("/", requireAdmin, store);
