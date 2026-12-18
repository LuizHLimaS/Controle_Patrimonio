import { Router } from "express";
import {
    index,
    show,
    store,
    update,
    destroy,
    previewImport,
    prepareImport,
    confirmImport,
    exportarPatrimonios,
    indexSituacoes,
    proximoCodigo
} from "../controllers/patrimonio.controller.js";

import { requireAdmin } from "../middlewares/auth.middleware.js";
import { uploadPlanilha } from "../middlewares/uploadPlanilha.middleware.js";

export const patrimonioRoutes = Router();

patrimonioRoutes.get("/", requireAdmin, index);

patrimonioRoutes.get("/situacoes", requireAdmin, indexSituacoes);

patrimonioRoutes.get("/proximo-codigo", requireAdmin, proximoCodigo);

patrimonioRoutes.get("/export", requireAdmin, exportarPatrimonios);

patrimonioRoutes.get("/:id", requireAdmin, show);

patrimonioRoutes.post("/", requireAdmin, store);
patrimonioRoutes.put("/:id", requireAdmin, update);
patrimonioRoutes.delete("/:id", requireAdmin, destroy);

patrimonioRoutes.post("/import/preview", requireAdmin, uploadPlanilha, previewImport);
patrimonioRoutes.post("/import/prepare", requireAdmin, uploadPlanilha, prepareImport);
patrimonioRoutes.post("/import/confirm", requireAdmin, uploadPlanilha, confirmImport);