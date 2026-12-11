
import { Router } from "express";
import { 
    index, 
    show, 
    store,
    update,
    destroy,
    previewImport
} from "../controllers/patrimonio.controller.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";
import { uploadPlanilha } from "../middlewares/uploadPlanilha.middleware.js";

export const patrimonioRoutes = Router();

patrimonioRoutes.get("/", requireAdmin, index);
patrimonioRoutes.get("/:id", requireAdmin, show);
patrimonioRoutes.post("/", requireAdmin, store);
patrimonioRoutes.put("/:id", requireAdmin, update);
patrimonioRoutes.delete("/:id", requireAdmin, destroy);
patrimonioRoutes.post("/import/preview",requireAdmin,uploadPlanilha,previewImport);