
import { prisma } from "../config/database.js";
import type { CreateSetorInput } from "../validators/setor.validator.js";

export async function getAllSetores() {
  return await prisma.setores.findMany({
    orderBy: {
      nome: "asc"
    }
  });
}

export async function getSetorById(id: number) {
  return await prisma.setores.findUnique({
    where: {
      id
    }
  });
}

export async function createSetor(data: CreateSetorInput) {
  const nomeNormalizado = data.nome.trim();

  const setorExistente = await prisma.setores.findFirst({
    where: {
      nome: {
        equals: nomeNormalizado,
        mode: "insensitive"
      }
    }
  });

  if (setorExistente) {
    throw new Error("SETOR_ALREADY_EXISTS");
  }

  return await prisma.setores.create({
    data: {
      nome: nomeNormalizado,
      descricao: data.descricao?.trim() || null
    }
  });
}