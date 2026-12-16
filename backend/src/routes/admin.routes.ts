import { Router } from "express";
import { requireAdmin } from "../middlewares/auth.middleware.js";
import { gerarQrCode } from "../controllers/patrimonioQr.controller.js";

export const adminRoutes = Router();

adminRoutes.use(requireAdmin);

adminRoutes.get("/", (_req, res) => {
  res.json({
    message: "Área administrativa autorizada."
  });
});

adminRoutes.get("/patrimonios/:id/qrcode", gerarQrCode);