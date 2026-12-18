
import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { createPatrimonio, getAllPatrimonios, getPatrimonioById, updatePatrimonio, deletePatrimonio,   getAllSituacoes, getProximoCodigoPatrimonial } from "../services/patrimonio.service.js";
import { ListPatrimoniosSchema, createPatrimonioSchema, updatePatrimonioSchema } from "../validators/patrimonio.validator.js";
import { analisarPlanilha, compararSetores, prepararImportacao, confirmarImportacao, type DecisoesImportacao } from "../services/patrimonioImport.service.js";
import { exportarPatrimoniosExcel } from "../services/patrimonioExport.service.js";
import { uploadPlanilha } from "../middlewares/uploadPlanilha.middleware.js";

export async function index(req: Request, res: Response) {
  try {
    const parsed = ListPatrimoniosSchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Parâmetros de consulta inválidos.",
        errors: parsed.error.flatten().fieldErrors
      });
    }

    const resultado = await getAllPatrimonios(parsed.data);

    return res.status(200).json({
      message: "Patrimônios encontrados com sucesso.",
      ...resultado
    });

  } catch (error) {
    console.error("Erro ao buscar patrimônios:", error);

    return res.status(500).json({
      message: "Erro interno ao buscar patrimônios."
    });
  }
};

export async function show(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do patrimônio inválido."
      });
    }

    const patrimonio = await getPatrimonioById(id);

    if (!patrimonio) {
      return res.status(404).json({
        message: "Patrimônio não encontrado."
      });
    }

    return res.status(200).json({
      message: "Patrimônio encontrado com sucesso.",
      patrimonio
    });
  } catch (error) {
    console.error("Erro ao buscar patrimônio:", error);

    return res.status(500).json({
      message: "Erro interno ao buscar patrimônio."
    });
  }
}

export async function store(req: Request, res: Response) {
  try {
    const parsed = createPatrimonioSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados do patrimônio inválidos.",
        errors: parsed.error.flatten().fieldErrors
      });
    }

    const userId = req.session.userid;

    if (!userId) {
      return res.status(401).json({
        message: "Usuário não autenticado."
      });
    }

    const patrimonio = await createPatrimonio(
      parsed.data,
      userId
    );

    return res.status(201).json({
      message: "Patrimônio cadastrado com sucesso.",
      patrimonio
    });

  } catch (err) {
    if (err instanceof Error && err.message === "SETOR_NOT_FOUND") {
      return res.status(404).json({
        message: "Setor não encontrado."
      });
    }

    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return res.status(409).json({
        message: "Já existe um patrimônio com esse código."
      });
    }

    console.error("Erro ao cadastrar patrimônio:", err);

    return res.status(500).json({
      message: "Erro interno ao cadastrar patrimônio."
    });
  }
}

export async function update(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do patrimônio inválido."
      });
    }

    const parsed = updatePatrimonioSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Dados do patrimônio inválidos.",
        errors: parsed.error.flatten().fieldErrors
      });
    }

    const userId = req.session.userid;

    if (!userId) {
      return res.status(401).json({
        message: "Usuário não autenticado."
      });
    }

    const patrimonio = await updatePatrimonio(
      id,
      parsed.data,
      userId
    );

    return res.status(200).json({
      message: "Patrimônio atualizado com sucesso.",
      patrimonio
    });

  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PATRIMONIO_NOT_FOUND") {
        return res.status(404).json({
          message: "Patrimônio não encontrado."
        });
      }

      if (error.message === "SETOR_NOT_FOUND") {
        return res.status(404).json({
          message: "Setor não encontrado."
        });
      }

      if (error.message === "PATRIMONIO_CODE_ALREADY_EXISTS") {
        return res.status(409).json({
          message: "Já existe um patrimônio com esse código."
        });
      }
    }

    console.error("Erro ao atualizar patrimônio:", error);

    return res.status(500).json({
      message: "Erro interno ao atualizar patrimônio."
    });
  }
}

export async function destroy(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID do patrimônio inválido."
      });
    }

    const userId = req.session.userid;

    if (!userId) {
      return res.status(401).json({
        message: "Usuário não autenticado."
      });
    }

    await deletePatrimonio(id, userId);

    return res.status(200).json({
      message: "Patrimônio excluído com sucesso."
    });

  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "PATRIMONIO_NOT_FOUND"
    ) {
      return res.status(404).json({
        message: "Patrimônio não encontrado ou já excluído."
      });
    }

    console.error("Erro ao excluir patrimônio:", error);

    return res.status(500).json({
      message: "Erro interno ao excluir patrimônio."
    });
  }
}



export async function previewImport(req: Request, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Nenhuma planilha foi enviada."
      });
    }

    const resultado = await analisarPlanilha(req.file.buffer);

    const comparacao = await compararSetores(
      resultado.patrimonios
    );

    return res.status(200).json({
      message: "Planilha analisada com sucesso.",

      arquivo: req.file.originalname,

      resumo: {
        totalLinhas: resultado.totalLinhas,
        totalValidas: resultado.totalValidas,
        totalComErros: resultado.totalComErros,
        totalSetores: comparacao.setoresEncontrados.length +
          comparacao.setoresDesconhecidos.length,
        totalSetoresEncontrados:
          comparacao.setoresEncontrados.length,
        totalSetoresDesconhecidos:
          comparacao.setoresDesconhecidos.length,
        totalPatrimoniosSemSetor:
          comparacao.patrimoniosSemSetor.length
      },

      setoresEncontrados: comparacao.setoresEncontrados,

      setoresDesconhecidos: comparacao.setoresDesconhecidos,

      patrimoniosSemSetor: comparacao.patrimoniosSemSetor,

      setoresDisponiveis: comparacao.setoresDisponiveis,

      patrimonios: resultado.patrimonios
    });

  } catch (error) {
    console.error("Erro ao analisar planilha:", error);

    return res.status(400).json({
      message: "Não foi possível processar a planilha.",
      error: error instanceof Error
        ? error.message
        : "Erro desconhecido."
    });
  }
}

export async function prepareImport(
  req: Request,
  res: Response
) {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Envie uma planilha no campo 'arquivo'."
      });
    }

    if (typeof req.body.decisoes !== "string") {
      return res.status(400).json({
        message: "Envie as decisões no campo 'decisoes'."
      });
    }

    let decisoes: DecisoesImportacao;

    try{
      decisoes = JSON.parse(req.body.decisoes);
    } catch {
      return res.status(400).json({
        message: "O campo 'decisoes' contém um JSON inválido."
      });
    }

    if (
      !decisoes ||
      typeof decisoes !== "object" ||
      !Array.isArray(decisoes.decisoesSetores) ||
      !Array.isArray(decisoes.decisoesSemSetor) ||
  (
    decisoes.correcoesCodigos !== undefined &&
    !Array.isArray(decisoes.correcoesCodigos)
  )
    ) {
      return res.status(400).json({
        message: "A estrutura das decisões é invalida",
        esperado: {
          decisoesSetores: [],
          decisoesSemSetor: [],
          correcoesCodigos: []
        }
      });
    }
        if (
          decisoes.correcoesCodigos?.some(
            (correcao) =>
            !Number.isInteger(correcao.linha) ||
            correcao.linha <= 0 ||
            !Number.isInteger(correcao.cd_patrimonial)
          ) 
    ) {
      return res.status(400).json({
        message: "Existem correções de códigos com dados inválidos."
      });
    }

    const resultadoPlanilha = await analisarPlanilha(req.file.buffer);

    const resultado = await prepararImportacao(
      resultadoPlanilha.patrimonios,
      decisoes
    );

    return res.status(
      resultado.prontoParaImportar ? 200 : 422
    ).json({
      message: resultado.prontoParaImportar ? "Importação preparada com sucesso." : "Existem pendências que precisam ser resolvidas.",
      arquivo: req.file.originalname,
      ...resultado
    });

  } catch (error) {
    console.error("Erro ao preparar importação: ", error);

    return res.status(500).json({
      message: "Erro interno ao preparar a importação."
    })
  }  
}


export async function confirmImport(req: Request,res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({message: "Envie uma planilha no campo 'arquivo'."});
    }

    if (typeof req.body.decisoes !== "string") {
      return res.status(400).json({message: "Envie as decisões no campo 'decisoes'."});
    }

    const userId = Number(req.session.userid);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({message: "Usuário não autenticado."});
    }

    let decisoes: DecisoesImportacao;

    try {
      decisoes = JSON.parse(req.body.decisoes);
    } catch {
      return res.status(400).json({message: "O campo 'decisoes' contém um JSON inválido."});
    }

    if (
      !decisoes ||
      typeof decisoes !== "object" ||
      !Array.isArray(decisoes.decisoesSetores) ||
      !Array.isArray(decisoes.decisoesSemSetor) ||
  (
    decisoes.correcoesCodigos !== undefined &&
    !Array.isArray(decisoes.correcoesCodigos)
  )
    ) {
      return res.status(400).json({
      message: "A estrutura das decisões é inválida.",
      esperado: {
      decisoesSetores: [],
      decisoesSemSetor: [],
      correcoesCodigos: []
        }
      });
    }
    if (
      decisoes.correcoesCodigos?.some(
        (correcao) =>
          !Number.isInteger(correcao.linha) ||
          correcao.linha <= 0 ||
          !Number.isInteger(correcao.cd_patrimonial)
      )
    ) {
      return res.status(400).json({
        message: "Existem correções de códigos com dados inválidos."
      });
    }

    const resultadoPlanilha = await analisarPlanilha(req.file.buffer);

    const resultado = await confirmarImportacao(
      resultadoPlanilha.patrimonios,
      decisoes,
      userId
    );

    if (!resultado.sucesso) {
      return res.status(422).json(resultado);
    }

    return res.status(200).json({
      arquivo: req.file.originalname,
      ...resultado
    });

  } catch (error) {
    console.error("Erro ao confirmar importação:", error);

    return res.status(500).json({
      message: error instanceof Error
        ? error.message
        : "Erro interno ao confirmar a importação."
    });
  }
}

export async function exportarPatrimonios(req: Request, res: Response) {
  try {
    const arquivo = await exportarPatrimoniosExcel();

    const dataAtual = new Date()
      .toISOString()
      .slice(0, 10);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="patrimonios_${dataAtual}.xlsx"`
    );

    res.setHeader(
      "Content-Length",
      arquivo.length
    );

    return res.status(200).send(arquivo);

  } catch (error) {
    console.error("Erro ao exportar patrimônios:", error);

    return res.status(500).json({
      message: "Erro interno ao exportar patrimônios.",
    });
  }
}

export async function indexSituacoes(
  req: Request,
  res: Response
) {
  try {
    const situacoes = await getAllSituacoes();

    return res.status(200).json({
      message: "Situações encontradas com sucesso.",
      situacoes,
    });
  } catch (error) {
    console.error("Erro ao buscar situações:", error);

    return res.status(500).json({
      message: "Erro interno ao buscar as situações dos patrimônios.",
    });
  }
}

export async function proximoCodigo(req: Request, res: Response) {
  try {
    const cd_patrimonial = await getProximoCodigoPatrimonial();

    return res.status(200).json({
      message: "Próximo código patrimonial encontrado com sucesso.",
      cd_patrimonial,
    });
  } catch (error) {
    console.error("Erro ao buscar próximo código patrimonial:", error);

    return res.status(500).json({
      message: "Erro interno ao buscar o próximo código patrimonial.",
    });
  }
}