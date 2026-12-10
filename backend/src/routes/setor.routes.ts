
import { Router } from "express";
import {
  index,
  show,
  store
} from "../controllers/setor.controller.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";

export const setorRoutes = Router();

setorRoutes.get("/", requireAdmin, index);
setorRoutes.get("/:id", requireAdmin, show);
setorRoutes.post("/", requireAdmin, store);