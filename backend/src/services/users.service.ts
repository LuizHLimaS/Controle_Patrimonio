
import argon2 from "argon2";
import { prisma } from "../config/database.js";

import type {
  CreateUserInput,
  UpdateUserInput,
} from "../validators/users.validator.js";

// ---------------- LISTAR ---------------- //

export async function getAllUsers() {
  return prisma.users.findMany({
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      active: true,
      created_at: true,
      updated_at: true,
    },
    orderBy: {
      username: "asc",
    },
  });
}

// ---------------- CONSULTAR ---------------- //

export async function getUserById(id: number) {
  return prisma.users.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      active: true,
      created_at: true,
      updated_at: true,
    },
  });
}

// ---------------- CADASTRAR ---------------- //

export async function createUser(data: CreateUserInput) {
  const existingUser = await prisma.users.findUnique({
    where: {
      email: data.email,
    },
  });

  if (existingUser) {
    throw new Error("USER_ALREADY_EXISTS");
  }

  const hashedPassword = await argon2.hash(data.password, {
    type: argon2.argon2id,
  });

  return prisma.users.create({
    data: {
      username: data.username,
      email: data.email,
      password: hashedPassword,
      role: data.role,
      active: true,
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      active: true,
      created_at: true,
      updated_at: true,
    },
  });
}

// ---------------- ATUALIZAR ---------------- //

export async function updateUser(
  id: number,
  data: UpdateUserInput,
  currentUserId: number
) {
  const user = await prisma.users.findUnique({
    where: { id },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  if (
    id === currentUserId &&
    data.role !== undefined &&
    data.role !== "SUPER_ADMIN"
  ) {
    throw new Error("CANNOT_CHANGE_OWN_ROLE");
  }

  if (
    user.role === "SUPER_ADMIN" &&
    data.role !== undefined &&
    data.role !== "SUPER_ADMIN"
  ) {
    const activeSuperAdmins = await prisma.users.count({
      where: {
        role: "SUPER_ADMIN",
        active: true,
      },
    });

    if (user.active && activeSuperAdmins <= 1) {
      throw new Error("LAST_SUPER_ADMIN");
    }
  }

  if (data.email !== undefined) {
    const existingUser = await prisma.users.findFirst({
      where: {
        email: data.email,
        id: { not: id },
      },
    });

    if (existingUser) {
      throw new Error("USER_ALREADY_EXISTS");
    }
  }

  return prisma.users.update({
    where: { id },
    data: {
      ...(data.username !== undefined && {
        username: data.username,
      }),
      ...(data.email !== undefined && {
        email: data.email,
      }),
      ...(data.role !== undefined && {
        role: data.role,
      }),
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      active: true,
      created_at: true,
      updated_at: true,
    },
  });
}

// ---------------- ATIVAR / INATIVAR ---------------- //

export async function updateUserStatus(
  id: number,
  active: boolean,
  currentUserId: number
) {
  const user = await prisma.users.findUnique({
    where: { id },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  if (id === currentUserId && !active) {
    throw new Error("CANNOT_DEACTIVATE_SELF");
  }

  if (
    user.role === "SUPER_ADMIN" &&
    user.active &&
    !active
  ) {
    const activeSuperAdmins = await prisma.users.count({
      where: {
        role: "SUPER_ADMIN",
        active: true,
      },
    });

    if (activeSuperAdmins <= 1) {
      throw new Error("LAST_SUPER_ADMIN");
    }
  }

  return prisma.users.update({
    where: { id },
    data: { active },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      active: true,
      created_at: true,
      updated_at: true,
    },
  });
}
