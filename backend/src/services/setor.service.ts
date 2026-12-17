
import { prisma } from "../config/database.js";
import type { CreateSetorInput, UpdateSetorInput } from "../validators/setor.validator.js";

//----------------READ----------------//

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

//----------------CREATE----------------//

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

//----------------UPDATE----------------//

export async function updateSetor(
  id: number,
  data: UpdateSetorInput
) {

  const setor = await prisma.setores.findUnique({
    where: { id }
  });

  if (!setor) {
    throw new Error("SETOR_NOT_FOUND");
  }

  const nomeNormalizado = data.nome.trim();

  const setorExistente = await prisma.setores.findFirst({
    where: {
      id: {
        not: id
      },
      nome: {
        equals: nomeNormalizado,
        mode: "insensitive"
      }
    }
  });

  if (setorExistente) {
    throw new Error("SETOR_ALREADY_EXISTS");
  }

  return await prisma.setores.update({
    where: { id },
    data: {
      nome: nomeNormalizado,
      ...(data.descricao !== undefined && {
        descricao: data.descricao?.trim() || null
      })
    }
  });
}

//----------------DELETE----------------//

export async function deleteSetor(id: number) {

  const setor = await prisma.setores.findUnique({
    where: { id }
  });

  if (!setor) {
    throw new Error("SETOR_NOT_FOUND");
  }

  const quantidadePatrimonios = await prisma.patrimonios.count({
    where: {
      setor_id: id,
      deleted_at: null
    }
  });

  if (quantidadePatrimonios > 0) {
    throw new Error("SETOR_HAS_PATRIMONIOS");
  }

  return await prisma.setores.delete({
    where: { id }
  });
}


export async function getPatrimoniosBySetor(id: number) {
  const setor = await prisma.setores.findUnique({
    where: { id },
  });

  if (!setor) {
    throw new Error("SETOR_NOT_FOUND");
  }

  return prisma.patrimonios.findMany({
    where: {
      setor_id: id,
      deleted_at: null,
    },
    select: {
      id: true,
      cd_patrimonial: true,
      descricao: true,
    },
    orderBy: {
      cd_patrimonial: "asc",
    },
  });
}
