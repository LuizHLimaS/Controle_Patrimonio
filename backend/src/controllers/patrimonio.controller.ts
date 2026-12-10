
import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { createPatrimonio } from "../services/patrimonio.service.js";
import { createPatrimonioSchema } from "../validators/patrimonio.validator.js";

export async function store(req: Request, res: Response) {
  try {
    const parsed = createPatrimonioSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados do patrimônio inválidos.",
        errors: parsed.error.flatten().fieldErrors
      });
    }

    const userId = req.session.userid;

    if (!userId) {
      return res.status(401).json({
        message: "Usuário não autenticado."
      });
    }

    const patrimonio = await createPatrimonio(
      parsed.data,
      userId
    );

    return res.status(201).json({
      message: "Patrimônio cadastrado com sucesso.",
      patrimonio
    });

  } catch (err) {
    if (err instanceof Error && err.message === "SETOR_NOT_FOUND") {
      return res.status(404).json({
        message: "Setor não encontrado."
      });
    }

    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return res.status(409).json({
        message: "Já existe um patrimônio com esse código."
      });
    }

    console.error("Erro ao cadastrar patrimônio:", err);

    return res.status(500).json({
      message: "Erro interno ao cadastrar patrimônio."
    });
  }
}
