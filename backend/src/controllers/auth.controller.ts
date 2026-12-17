import {z} from "zod";
import type { Request, Response } from "express";
import { authenticateAdmin } from "../services/auth.service.js";
import { prisma } from "../config/database.js";
import argon2 from "argon2";
import { sendEmail } from "../services/email.service.js";

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(128)
});
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(12).max(128),
});

export async function login(req: Request, res: Response) {
    try{
        const parsed =  loginSchema.safeParse(req.body);
        
        if (!parsed.success) {
            return res.status(400).json({
                message: "Dados de login inválidos.",
            });
        }
        const user = await authenticateAdmin(
        parsed.data.email, 
        parsed.data.password
    );

    if (!user) {
        return res.status(401).json({
            message: "Credenciais inválidas."
        });
    }
    
    await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => {
            if (err) reject(err);
            else resolve();        
        });
    });
    
    req.session.userid = user.id;
    if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
        return res.status(403).json({
            message: "Perfil de usuário inválido.",
        });
        }

    req.session.role = user.role;
    
    return res.json({
        message: "Login realizado com sucesso.",
        user
    });
    } catch (err) {
        console.error("Erro ao realizar login:", err);
        return res.status(500).json({
            message: "Erro interno do servidor."
        });
    }
}

export function logout(req: Request, res: Response) {
    req.session.destroy((err) => {
        if (err) 
            return res.status(500).json({
                message: "Não foi possivel encerrar a sessão."
            });
    res.clearCookie("patrimonio.sid", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    });

    return res.json({
        message: "Logout realizado com sucesso."
    })
});
}

export async function me(req: Request, res: Response) {
    try {

        const userId = req.session.userid;

        if (!userId){
            return res.status(401).json({
                message: "Sessão inválida."
            });
        }

        const user = await prisma.users.findUnique({
            where: {
                id: userId
            },
            select: {
                id: true,
                email: true,
                role: true,
                active: true
            }
        });

        if (!user || !user.active) {
            return res.status(401).json({
                message: "Sessão inválida ou usuário inativo."
            });
        }

        return res.json({
            authenticated: true,
            user: {
                id: user.id,
                email: user.email,
                role: user.role
            }
        });

    } catch (err) {
        console.error("Erro ao verificar sessão:", err);

        return res.status(500).json({
            message: "Erro interno do servidor."
        });
    }
}


export async function changePassword(req: Request, res: Response) {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados para alteração de senha inválidos.",
      });
    }

    const userId = req.session.userid;

    if (!userId) {
      return res.status(401).json({
        message: "Sessão inválida.",
      });
    }

    const user = await prisma.users.findUnique({
      where: { id: userId },
    });

    if (!user || !user.active) {
      return res.status(401).json({
        message: "Usuário não encontrado ou inativo.",
      });
    }

    const senhaAtualValida = await argon2.verify(
      user.password,
      parsed.data.currentPassword
    );

    if (!senhaAtualValida) {
      return res.status(400).json({
        message: "A senha atual está incorreta.",
      });
    }

    if (parsed.data.currentPassword === parsed.data.newPassword) {
      return res.status(400).json({
        message: "A nova senha deve ser diferente da senha atual.",
      });
    }

    const novaSenhaHash = await argon2.hash(
      parsed.data.newPassword,
      {
        type: argon2.argon2id,
      }
    );

    await prisma.$transaction(async (tx) => {
      await tx.users.update({
        where: { id: userId },
        data: {
          password: novaSenhaHash,
        },
      });

      await tx.$executeRaw`
        DELETE FROM "user_sessions"
        WHERE "sess"->>'userid' = ${String(userId)}
      `;
    });

    await new Promise<void>((resolve, reject) => {
      req.session.destroy((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.clearCookie("patrimonio.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      message: "Senha alterada com sucesso. Faça login novamente.",
    });

  } catch (error) {
    console.error("Erro ao alterar senha:", error);

    return res.status(500).json({
      message: "Erro interno do servidor.",
    });
  }
}


export async function testEmail(req: Request, res: Response) {
  try {
    const email = z.string().email().safeParse(req.body.email);

    if (!email.success) {
      return res.status(400).json({
        message: "E-mail inválido.",
      });
    }

    await sendEmail({
      to: email.data,
      subject: "Teste de envio - Controle Patrimonial",
      html: `
        <h2>Teste de envio</h2>
        <p>O serviço de e-mail do Controle Patrimonial está funcionando!</p>
      `,
    });

    return res.status(200).json({
      message: "E-mail enviado com sucesso.",
    });
  } catch (error) {
    console.error("Erro no teste de e-mail:", error);

    return res.status(500).json({
      message: "Não foi possível enviar o e-mail.",
    });
  }
}