import { Prisma } from "@prisma/client";
import type { Request, Response } from "express";
import { createSetor, getPatrimoniosBySetor } from "../services/setor.service.js";
import { createSetorSchema, updateSetorSchema } from "../validators/setor.validator.js";
import { getAllSetores, getSetorById, updateSetor, deleteSetor } from "../services/setor.service.js";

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

export async function update(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do setor inválido."
      });
    }

    const parsed = updateSetorSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados do setor inválidos.",
        errors: parsed.error.flatten().fieldErrors
      });
    }

    const setor = await updateSetor(id, parsed.data);

    return res.status(200).json({
      message: "Setor atualizado com sucesso.",
      setor
    });

  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "SETOR_NOT_FOUND") {
        return res.status(404).json({
          message: "Setor não encontrado."
        });
      }

      if (err.message === "SETOR_ALREADY_EXISTS") {
        return res.status(409).json({
          message: "Já existe um setor com esse nome."
        });
      }
    }

    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return res.status(409).json({
        message: "Já existe um setor com esse nome."
      });
    }

    console.error("Erro ao atualizar setor:", err);

    return res.status(500).json({
      message: "Erro interno ao atualizar setor."
    });
  }
}


export async function destroy(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do setor inválido."
      });
    }

    await deleteSetor(id);

    return res.status(200).json({
      message: "Setor excluído com sucesso."
    });

  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "SETOR_NOT_FOUND") {
        return res.status(404).json({
          message: "Setor não encontrado."
        });
      }

      if (err.message === "SETOR_HAS_PATRIMONIOS") {
        return res.status(409).json({
          message: "Não é possível excluir um setor que possui patrimônios vinculados."
        });
      }
    }

    console.error("Erro ao excluir setor:", err);

    return res.status(500).json({
      message: "Erro interno ao excluir setor."
    });
  }
}

export async function listarPatrimoniosDoSetor(
  req: Request,
  res: Response
) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do setor inválido.",
      });
    }

    const patrimonios = await getPatrimoniosBySetor(id);

    return res.status(200).json({
      message: "Patrimônios do setor encontrados com sucesso.",
      patrimonios,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "SETOR_NOT_FOUND") {
      return res.status(404).json({
        message: "Setor não encontrado.",
      });
    }

    console.error("Erro ao listar patrimônios do setor:", err);

    return res.status(500).json({
      message: "Erro interno ao listar patrimônios do setor.",
    });
  }
}


