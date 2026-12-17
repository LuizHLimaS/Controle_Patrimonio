
import { Router } from "express";
import {
  index,
  show,
  store,
  update,
  destroy,
  listarPatrimoniosDoSetor
} from "../controllers/setor.controller.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";

export const setorRoutes = Router();

setorRoutes.get("/", requireAdmin, index);
setorRoutes.get("/:id", requireAdmin, show);
setorRoutes.post("/", requireAdmin, store);
setorRoutes.put("/:id", requireAdmin, update);
setorRoutes.delete("/:id", requireAdmin, destroy);
setorRoutes.get("/:id/patrimonios",requireAdmin,listarPatrimoniosDoSetor);