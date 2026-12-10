
import type { Request, Response } from "express";
import { createSetor } from "../services/setor.service.js";
import { createSetorSchema } from "../validators/setor.validator.js";
import {
  getAllSetores,
  getSetorById
} from "../services/setor.service.js";

export async function index(req: Request, res: Response) {
  try {
    const setores = await getAllSetores();

    return res.status(200).json({
      message: "Setores encontrados com sucesso.",
      setores
    });
  } catch (err) {
    console.error("Erro ao listar setores:", err);

    return res.status(500).json({
      message: "Erro interno ao listar setores."
    });
  }
}

export async function show(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do setor inválido."
      });
    }

    const setor = await getSetorById(id);

    if (!setor) {
      return res.status(404).json({
        message: "Setor não encontrado."
      });
    }

    return res.status(200).json({
      message: "Setor encontrado com sucesso.",
      setor
    });
  } catch (err) {
    console.error("Erro ao consultar setor:", err);

    return res.status(500).json({
      message: "Erro interno ao consultar setor."
    });
  }
}


export async function store(req: Request, res: Response) {
  try {
    const parsed = createSetorSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados do setor inválidos.",
        errors: parsed.error.flatten().fieldErrors
      });
    }

    const setor = await createSetor(parsed.data);

    return res.status(201).json({
      message: "Setor cadastrado com sucesso.",
      setor
    });

  } catch (err) {
    if (err instanceof Error && err.message === "SETOR_ALREADY_EXISTS") {
      return res.status(409).json({
        message: "Já existe um setor com esse nome."
      });
    }

    console.error("Erro ao cadastrar setor:", err);

    return res.status(500).json({
      message: "Erro interno ao cadastrar setor."
    });
  }
}
