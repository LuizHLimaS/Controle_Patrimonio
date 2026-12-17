
import argon2 from "argon2";
import { prisma } from "../config/database.js";

export async function bootstrapSuperAdmin() {
  // Verifica se já existe um SUPER_ADMIN.
  const superAdmin = await prisma.users.findFirst({
    where: {
      role: "SUPER_ADMIN",
    },
  });

  if (superAdmin) {
    console.log("SUPER_ADMIN já cadastrado.");
    return;
  }

  // Credenciais necessárias para a criação inicial.
  const name = process.env.BOOTSTRAP_SUPER_ADMIN_NAME?.trim();
  const email = process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL?.trim();
  const password = process.env.BOOTSTRAP_SUPER_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "Configure BOOTSTRAP_SUPER_ADMIN_NAME, BOOTSTRAP_SUPER_ADMIN_EMAIL e BOOTSTRAP_SUPER_ADMIN_PASSWORD."
    );
  }

  if (password.length < 12) {
    throw new Error(
      "A senha inicial do SUPER_ADMIN deve ter pelo menos 12 caracteres."
    );
  }

  // Impede utilizar um e-mail já pertencente a outro usuário.
  const existingUser = await prisma.users.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error(
      "O e-mail informado para o SUPER_ADMIN já pertence a outro usuário."
    );
  }

  const hashedPassword = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  const user = await prisma.users.create({
    data: {
      username: name,
      email,
      password: hashedPassword,
      role: "SUPER_ADMIN",
      active: true,
    },
  });

  console.log(`SUPER_ADMIN criado: ${user.email}`);
}
