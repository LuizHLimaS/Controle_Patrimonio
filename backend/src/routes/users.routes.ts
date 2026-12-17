
import { Router } from "express";

import {
  index,
  show,
  store,
  update,
  updateStatus,
} from "../controllers/users.controller.js";

import { requireSuperAdmin } from "../middlewares/auth.middleware.js";

export const usersRoutes = Router();

usersRoutes.use(requireSuperAdmin);

usersRoutes.get("/", index);
usersRoutes.get("/:id", show);
usersRoutes.post("/", store);
usersRoutes.put("/:id", update);
usersRoutes.patch("/:id/status", updateStatus);
