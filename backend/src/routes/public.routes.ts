import { Router } from "express";
import { prisma } from "../config/database.js";

export const publicRoutes = Router();

publicRoutes.get("/patrimonios/:publicId", async (req, res) => {
  const { publicId } = req.params;

  const patrimonio = await prisma.patrimonios.findUnique({
  where: {
    id: Number(publicId),
    deleted_at: null
  },
  select: {
    id: true,
    cd_patrimonial: true,
    descricao: true,
    situacao: true,
    setor: {
      select: {
        id: true
      }
    }
  }
});

  if (!patrimonio) {
    return res.status(404).json({
      message: "Patrimônio não encontrado."
    });
  }

  return res.json(patrimonio);
});