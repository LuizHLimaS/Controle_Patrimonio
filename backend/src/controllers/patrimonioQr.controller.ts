
import type { Request, Response } from "express";
import { gerarQrCodePatrimonio } from "../services/patrimonioQr.service.js";

export async function gerarQrCode(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do patrimônio inválido.",
      });
    }

    const resultado = await gerarQrCodePatrimonio(id);

    res.setHeader("Content-Type", "image/png");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="patrimonio-${resultado.patrimonio.cd_patrimonial}-qrcode.png"`
    );

    return res.status(200).send(resultado.qrCode);

  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PATRIMONIO_NOT_FOUND") {
        return res.status(404).json({
          message: "Patrimônio não encontrado.",
        });
      }

      if (error.message === "PATRIMONIO_WITHOUT_PUBLIC_ID") {
        return res.status(409).json({
          message: "Patrimônio não possui identificador público.",
        });
      }
    }

    console.error("Erro ao gerar QR Code:", error);

    return res.status(500).json({
      message: "Erro interno ao gerar QR Code.",
    });
  }
}
