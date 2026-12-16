
import { Router } from "express";
import { prisma } from "../config/database.js";

export const publicRoutes = Router();

publicRoutes.get("/patrimonios/:publicId", async (req, res) => {
  try {
    const { publicId } = req.params;

    const patrimonio = await prisma.patrimonios.findFirst({
      where: {
        public_id: publicId,
        deleted_at: null,
      },
      select: {
      cd_patrimonial: true,
      descricao: true,
      situacao: true,
      data_movimentacao: true,
      observacao: true,
      created_at: true,
      updated_at: true,
      setor: {
        select: {
          nome: true,
        },
      },
    },
    });

    if (!patrimonio) {
      return res.status(404).json({
        message: "Patrimônio não encontrado.",
      });
    }

    return res.status(200).json(patrimonio);

  } catch (error) {
    console.error("Erro ao consultar patrimônio público:", error);

    return res.status(500).json({
      message: "Erro interno ao consultar patrimônio.",
    });
  }
});
