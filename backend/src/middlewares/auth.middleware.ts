
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../config/database.js";

async function validateSession(
  req: Request,
  res: Response
) {
  const userId = req.session?.userid;

  if (!userId) {
    res.status(401).json({
      message: "Autenticação necessária.",
    });
    return null;
  }

  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      active: true,
    },
  });

  if (
    !user ||
    !user.active ||
    (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")
  ) {
    res.status(401).json({
      message: "Sessão inválida ou usuário sem acesso.",
    });

    return null;
  }

  // Atualiza o perfil armazenado na sessão.
  req.session.role = user.role;

  return user;
}

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await validateSession(req, res);

    if (!user) return;

    return next();
  } catch (error) {
    console.error("Erro ao validar administrador:", error);

    return res.status(500).json({
      message: "Erro interno ao verificar autenticação.",
    });
  }
}

export async function requireSuperAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await validateSession(req, res);

    if (!user) return;

    if (user.role !== "SUPER_ADMIN") {
      return res.status(403).json({
        message: "Acesso exclusivo ao superadministrador.",
      });
    }

    return next();
  } catch (error) {
    console.error("Erro ao validar Super Admin:", error);

    return res.status(500).json({
      message: "Erro interno ao verificar autorização.",
    });
  }
}
