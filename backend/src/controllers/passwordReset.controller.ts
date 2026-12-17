
import type { Request, Response } from "express";
import { z } from "zod";
import argon2 from "argon2";
import { prisma } from "../config/database.js";
import { sendEmail } from "../services/email.service.js";
import {
  createPasswordResetToken,
  validatePasswordResetToken,
  hashToken,
  invalidatePreviousPasswordResetTokens,
  invalidatePasswordResetToken,
} from "../services/passwordReset.service.js";

const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
});

const verifyTokenSchema = z.object({
  token: z.string().min(1),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(12).max(128),
});

const GENERIC_MESSAGE =
  "Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.";

export async function forgotPassword(req: Request, res: Response) {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Informe um e-mail válido.",
      });
    }

    const email = parsed.data.email;

    const user = await prisma.users.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        active: true,
      },
    });

    if (!user || !user.active) {
      return res.status(200).json({
        message: GENERIC_MESSAGE,
      });
    }

    const { token } = await createPasswordResetToken(user.id);

    const frontendUrl = process.env.FRONTEND_URL;

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL não configurada.");
    }

    const resetUrl = new URL(
      "/redefinir-senha",
      frontendUrl
    );

    resetUrl.searchParams.set("token", token);

    try {
        await sendEmail({
          to: user.email,
          subject: "Recuperação de senha - Controle Patrimonial",
          html: `
            <h2>Recuperação de senha</h2>

            <p>Recebemos uma solicitação para redefinir sua senha.</p>

            <p>
              <a href="${resetUrl.toString()}">
                Redefinir minha senha
              </a>
            </p>

            <p>Este link expira em 30 minutos e só pode ser utilizado uma vez.</p>

            <p>Se você não solicitou essa alteração, ignore este e-mail.</p>
          `,
        });

        await invalidatePreviousPasswordResetTokens(user.id, token);

      } catch (emailError) {
        console.error("Falha no envio do e-mail de recuperação:", emailError);

        await invalidatePasswordResetToken(token);
      }
    return res.status(200).json({
      message: GENERIC_MESSAGE,
    });
  } catch (error) {
    console.error("Erro ao solicitar recuperação de senha:", error);

    return res.status(500).json({
      message: "Não foi possível processar a solicitação.",
    });
  }
}

export async function verifyResetToken(req: Request, res: Response) {
  try {
    const parsed = verifyTokenSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        valid: false,
        message: "Token inválido ou expirado.",
      });
    }

    const result = await validatePasswordResetToken(
      parsed.data.token
    );

    if (!result) {
      return res.status(400).json({
        valid: false,
        message: "Token inválido ou expirado.",
      });
    }

    return res.status(200).json({
      valid: true,
      message: "Token válido.",
      expiresAt: result.expiresAt,
    });
  } catch (error) {
    console.error("Erro ao validar token:", error);

    return res.status(500).json({
      message: "Não foi possível validar o token.",
    });
  }
}

export async function resetPassword(req: Request, res: Response) {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados inválidos. A senha deve ter pelo menos 12 caracteres.",
      });
    }

    const { token, newPassword } = parsed.data;

    const tokenData = await validatePasswordResetToken(token);

    if (!tokenData) {
      return res.status(400).json({
        message: "Token inválido ou expirado.",
      });
    }

    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    const tokenHash = hashToken(token);
    const now = new Date();

    const success = await prisma.$transaction(async (tx) => {
      const currentToken = await tx.passwordResetTokens.findFirst({
        where: {
          token_hash: tokenHash,
          user_id: tokenData.userId,
          used_at: null,
          expires_at: {
            gt: now,
          },
        },
        include: {
          user: {
            select: {
              active: true,
            },
          },
        },
      });

      if (!currentToken || !currentToken.user.active) {
        return false;
      }

      const consumed = await tx.passwordResetTokens.updateMany({
        where: {
          id: currentToken.id,
          used_at: null,
          expires_at: {
            gt: now,
          },
        },
        data: {
          used_at: now,
        },
      });

      if (consumed.count !== 1) {
        return false;
      }

      await tx.users.update({
        where: {
          id: tokenData.userId,
        },
        data: {
          password: passwordHash,
        },
      });

      await tx.$executeRaw`
        DELETE FROM "user_sessions"
        WHERE "sess"->>'userid' = ${String(currentToken.user_id)}
      `;

      await tx.passwordResetTokens.updateMany({
        where: {
          user_id: tokenData.userId,
          used_at: null,
        },
        data: {
          used_at: now,
        },
      });

      return true;
    });

    if (!success) {
      return res.status(400).json({
        message: "Token inválido ou expirado.",
      });
    }

    return res.status(200).json({
      message: "Senha redefinida com sucesso.",
    });
  } catch (error) {
    console.error("Erro ao redefinir senha:", error);

    return res.status(500).json({
      message: "Não foi possível redefinir a senha.",
    });
  }
}
