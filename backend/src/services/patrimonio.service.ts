import { prisma } from "../config/database.js";
import type {ListPatrimoniosInput,CreatePatrimonioInput, UpdatePatrimonioInput } from "../validators/patrimonio.validator.js";
import { randomUUID } from "node:crypto";

//----------------READ----------------//

export async function getAllPatrimonios(filters: ListPatrimoniosInput) {
  const {
    page,
    limit,
    cd_patrimonial,
    descricao,
    setor_id,
    situacao
  } = filters;

  const where = {
    deleted_at: null,

    ...(cd_patrimonial !== undefined && {
      cd_patrimonial
    }),

    ...(descricao !== undefined && {
      descricao: {
        contains: descricao,
        mode: "insensitive" as const
      }
    }),

    ...(setor_id !== undefined && {
      setor_id
    }),

    ...(situacao !== undefined && {
      situacao: {
        equals: situacao,
        mode: "insensitive" as const
      }
    })
  };

  const skip = (page - 1) * limit;

  const [patrimonios, total] = await prisma.$transaction([
    prisma.patrimonios.findMany({
      where,
      include: {
        setor: {
          select: {
            id: true,
            nome: true
          }
        }
      },
      orderBy: {
        created_at: "desc"
      },
      skip,
      take: limit
    }),

    prisma.patrimonios.count({
      where
    })
  ]);

  return {
    patrimonios,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

export async function getPatrimonioById(id: number) {
  return await prisma.patrimonios.findFirst({
    where: {
      id,
      deleted_at: null
    },
    include: {
      setor: {
        select: {
          id: true,
          nome: true
        }
      }
    }
  });
}


export async function getAllSituacoes(): Promise<string[]> {
  const resultado = await prisma.patrimonios.findMany({
    where: {
      deleted_at: null,
    },
    select: {
      situacao: true,
    },
    distinct: ["situacao"],
    orderBy: {
      situacao: "asc",
    },
  });

  return resultado.map((patrimonio) => patrimonio.situacao);
}

export async function getProximoCodigoPatrimonial(): Promise<number> {
  const resultado = await prisma.patrimonios.aggregate({
    _max: {
      cd_patrimonial: true,
    },
  });

  return (resultado._max.cd_patrimonial ?? 0) + 1;
}

//----------------CREATE----------------//

export async function createPatrimonio(
    data: CreatePatrimonioInput,
    userId: number
) {
    const setor = await prisma.setores.findUnique({
        where: {
            id: data.setor_id
        }
    });

    if (!setor) {
        throw new Error("SETOR_NOT_FOUND");
    }

    const patrimonio = await prisma.$transaction(async (tx) => {
        const novoPatrimonio = await tx.patrimonios.create({
            data: {
                cd_patrimonial: data.cd_patrimonial,
                public_id: randomUUID(),
                descricao: data.descricao ?? null,
                setor_id: data.setor_id,
                situacao: data.situacao,
                data_movimentacao: data.data_movimentacao ?? null,
                observacao: data.observacao ?? null
            },
            include: {
                setor: true
            }
        });

        await tx.historico.create({
            data: {
                patrimonio_id: novoPatrimonio.id,
                user_id: userId,
                acao: "CADASTRO",
                data_acao: new Date(),
                observacao: "Cadastro inicial do patrimônio."
            }
        });
        
        return novoPatrimonio;
});

return patrimonio;
}

//----------------UPDATE----------------//

export async function updatePatrimonio(
  id: number,
  data: UpdatePatrimonioInput,
  userId: number
) {
  return await prisma.$transaction(async (tx) => {
    const patrimonio = await tx.patrimonios.findFirst({
      where: {
        id,
        deleted_at: null
      }
    });

    if (!patrimonio) {
      throw new Error("PATRIMONIO_NOT_FOUND");
    }

    const setor = await tx.setores.findUnique({
      where: {
        id: data.setor_id
      }
    });

    if (!setor) {
      throw new Error("SETOR_NOT_FOUND");
    }

    
    const codigoExistente = await tx.patrimonios.findFirst({
      where: {
        cd_patrimonial: data.cd_patrimonial,
        id: {
          not: id
        }
      }
    });

    if (codigoExistente) {
      throw new Error("PATRIMONIO_CODE_ALREADY_EXISTS");
    }

    const patrimonioAtualizado = await tx.patrimonios.update({
      where: {
        id
      },
      data: {
        cd_patrimonial: data.cd_patrimonial,
        setor_id: data.setor_id,
        situacao: data.situacao,

        ...(data.descricao !== undefined && {
          descricao: data.descricao
        }),

        ...(data.data_movimentacao !== undefined && {
          data_movimentacao: data.data_movimentacao
        }),

        ...(data.observacao !== undefined && {
          observacao: data.observacao
        })
      },
      include: {
        setor: {
          select: {
            id: true,
            nome: true
          }
        }
      }
    });

    await tx.historico.create({
      data: {
        patrimonio_id: id,
        user_id: userId,
        acao: "ATUALIZACAO",
        data_acao: new Date(),
        observacao: data.observacao ?? "Dados do patrimônio atualizados."
      }
    });

    return patrimonioAtualizado;
  });
}

//----------------DELETE----------------//

export async function deletePatrimonio(id: number, userId: number) {
  return await prisma.$transaction(async (tx) => {
    const patrimonio = await tx.patrimonios.findFirst({
      where: {
        id,
        deleted_at: null
      }
    });

    if (!patrimonio) {
      throw new Error("PATRIMONIO_NOT_FOUND");
    }

    const patrimonioExcluido = await tx.patrimonios.update({
      where: {
        id
      },
      data: {
        deleted_at: new Date()
      }
    });

    await tx.historico.create({
      data: {
        patrimonio_id: id,
        user_id: userId,
        acao: "EXCLUSAO",
        data_acao: new Date(),
        observacao: "Patrimônio excluído logicamente."
      }
    });

    return patrimonioExcluido;
  });
}