
import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";

import {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
} from "../services/users.service.js";

import {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
} from "../validators/users.validator.js";

// ---------------- LISTAR ---------------- //

export async function index(_req: Request, res: Response) {
  try {
    const usuarios = await getAllUsers();

    return res.status(200).json({
      message: "Usuários encontrados com sucesso.",
      usuarios,
    });
  } catch (err) {
    console.error("Erro ao listar usuários:", err);

    return res.status(500).json({
      message: "Erro interno ao listar usuários.",
    });
  }
}

// ---------------- CONSULTAR ---------------- //

export async function show(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do usuário inválido.",
      });
    }

    const usuario = await getUserById(id);

    if (!usuario) {
      return res.status(404).json({
        message: "Usuário não encontrado.",
      });
    }

    return res.status(200).json({
      message: "Usuário encontrado com sucesso.",
      usuario,
    });
  } catch (err) {
    console.error("Erro ao consultar usuário:", err);

    return res.status(500).json({
      message: "Erro interno ao consultar usuário.",
    });
  }
}

// ---------------- CADASTRAR ---------------- //

export async function store(req: Request, res: Response) {
  try {
    const parsed = createUserSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados do usuário inválidos.",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const usuario = await createUser(parsed.data);

    return res.status(201).json({
      message: "Usuário cadastrado com sucesso.",
      usuario,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "USER_ALREADY_EXISTS") {
      return res.status(409).json({
        message: "Já existe um usuário com esse e-mail.",
      });
    }

    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const target = err.meta?.target;

      if(Array.isArray(target) && target.includes("email")) {
        return res.status(409).json({
          message: "Já existe um usuário com esse e-mail.",
        });
      }
      return res.status(409).json({
        message: "Já existe um registro com um dado que precisa ser único.",
      });
    }

    console.error("Erro ao cadastrar usuário:", err);

    return res.status(500).json({
      message: "Erro interno ao cadastrar usuário.",
    });
  }
}

// ---------------- ATUALIZAR ---------------- //

export async function update(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do usuário inválido.",
      });
    }

    const parsed = updateUserSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados do usuário inválidos.",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const usuario = await updateUser(
      id,
      parsed.data,
      req.session.userid!
    );

    return res.status(200).json({
      message: "Usuário atualizado com sucesso.",
      usuario,
    });
  } catch (err) {
    if (err instanceof Error) {
      switch (err.message) {
        case "USER_NOT_FOUND":
          return res.status(404).json({
            message: "Usuário não encontrado.",
          });

        case "USER_ALREADY_EXISTS":
          return res.status(409).json({
            message: "Já existe um usuário com esse e-mail.",
          });

        case "LAST_SUPER_ADMIN":
          return res.status(409).json({
            message: "Não é possível rebaixar o último Super Admin ativo.",
          });

        case "CANNOT_CHANGE_OWN_ROLE":
          return res.status(403).json({
            message: "Você não pode rebaixar o próprio perfil.",
          });
      }
    }

    console.error("Erro ao atualizar usuário:", err);

    return res.status(500).json({
      message: "Erro interno ao atualizar usuário.",
    });
  }
}

// ---------------- ATIVAR / INATIVAR ---------------- //

export async function updateStatus(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do usuário inválido.",
      });
    }

    const parsed = updateUserStatusSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados de status inválidos.",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const usuario = await updateUserStatus(
      id,
      parsed.data.active,
      req.session.userid!
    );

    return res.status(200).json({
      message: parsed.data.active
        ? "Usuário ativado com sucesso."
        : "Usuário inativado com sucesso.",
      usuario,
    });
  } catch (err) {
    if (err instanceof Error) {
      switch (err.message) {
        case "USER_NOT_FOUND":
          return res.status(404).json({
            message: "Usuário não encontrado.",
          });

        case "CANNOT_DEACTIVATE_SELF":
          return res.status(403).json({
            message: "Você não pode inativar a própria conta.",
          });

        case "LAST_SUPER_ADMIN":
          return res.status(409).json({
            message: "Não é possível inativar o último Super Admin ativo.",
          });
      }
    }

    console.error("Erro ao alterar status do usuário:", err);

    return res.status(500).json({
      message: "Erro interno ao alterar status do usuário.",
    });
  }
}
