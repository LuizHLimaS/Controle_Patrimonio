
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../config/database.js";

const TOKEN_EXPIRATION_MINUTES = 30;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function cleanupPasswordResetTokens() {
  const now = new Date();

  await prisma.passwordResetTokens.deleteMany({
    where: {
      OR: [
        {
          expires_at: {
            lte: now,
          },
        },
        {
          used_at: {
            not: null,
          },
        },
      ],
    },
  });
}

export async function createPasswordResetToken(userId: number) {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + TOKEN_EXPIRATION_MINUTES * 60 * 1000
  );
  await cleanupPasswordResetTokens();

  await prisma.$transaction(async (tx) => {
    
    await tx.passwordResetTokens.create({
      data: {
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
      },
    });
  });

  return {
    token,
    expiresAt,
  };
}

export async function validatePasswordResetToken(token: string) {
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return null;
  }

  const tokenHash = hashToken(token);

  const resetToken = await prisma.passwordResetTokens.findFirst({
    where: {
      token_hash: tokenHash,
      used_at: null,
      expires_at: {
        gt: new Date(),
      },
    },
    include: {
      user: {
        select: {
          id: true,
          active: true,
        },
      },
    },
  });

  if (!resetToken || !resetToken.user.active) {
    return null;
  }

  return {
    userId: resetToken.user_id,
    expiresAt: resetToken.expires_at,
  };
}
export async function invalidatePreviousPasswordResetTokens(
  userId: number,
  currentToken: string
) {
  await prisma.passwordResetTokens.updateMany({
    where: {
      user_id: userId,
      token_hash: {
        not: hashToken(currentToken),
      },
      used_at: null,
    },
    data: {
      used_at: new Date(),
    },
  });
}

export async function invalidatePasswordResetToken(token: string) {
  await prisma.passwordResetTokens.updateMany({
    where: {
      token_hash: hashToken(token),
      used_at: null,
    },
    data: {
      used_at: new Date(),
    },
  });
}