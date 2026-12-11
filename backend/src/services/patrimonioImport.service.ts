import ExcelJS from "exceljs"
import { Buffer } from "node:buffer";
import { prisma } from "../config/database.js";

type PatrimonioImportado = {
    linha: number;
    cd_patrimonial: number | null;
    descricao: string | null;
    setor: string;
    situacao: string;
    data_movimentacao: Date | null;
    observacao: string | null;
    problemas: string[];
};

function normalizarTexto(valor: string): string {
    return valor
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
}

function normalizarNomeSetor(nome: string): string {
  return nome.trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizarCabecalho(valor: string): string {
    return normalizarTexto(valor)
    .replace(/\s+/g, "_")
    .replace(/-/g, "_");
}

function obterTexto(valor: ExcelJS.CellValue): string {
    if (valor === null || valor === undefined) {
        return "";
    }

    if (valor instanceof Date) {
        return valor.toISOString();
    }

    if (typeof valor === "object") {
        if ("text" in valor && typeof valor.text === "string") {
            return valor.text.trim();
        }
        if ("result" in valor) {
            return String(valor.result ?? "").trim();
        }
        if ("richText" in valor) {
            return valor.richText.map((item) => item.text).join("").trim();
        }
        return "";
    }
    return String(valor).trim();
}

function converterData(valor: ExcelJS.CellValue): Date | null {
    if (valor === null || valor === "") {
        return null;
    }
    if (valor instanceof Date) {
        return Number.isNaN(valor.getTime()) ? null : valor;
    }
    if (typeof valor === "number") {
        const data = new Date(
            Date.UTC(1899, 11, 30) + valor *24*60*60*1000
        );

        return Number.isNaN(data.getTime()) ? null : data;
    }
    const texto = obterTexto(valor);

    const formatoISO = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (formatoISO) {
    const [, ano, mes, dia] = formatoISO;
    const data = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));

    return Number.isNaN(data.getTime()) ? null : data;
  }

  return null;
}


export async function analisarPlanilha(buffer: Buffer) {
  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);

  const worksheet = workbook.worksheets[0];

  if (!worksheet) {
    throw new Error("A planilha não possui nenhuma aba.");
  }

  const cabecalhos: Record<string, number> = {};

  worksheet.getRow(1).eachCell((cell, columnNumber) => {
    const nome = normalizarCabecalho(obterTexto(cell.value));
    if (nome) {
      cabecalhos[nome] = columnNumber;
    }
  });

  const colunasObrigatorias = [
    "cd_patrimonial",
    "setor",
  ];

  const colunasAusentes = colunasObrigatorias.filter(
    (coluna) => !cabecalhos[coluna]
  );

  if (colunasAusentes.length > 0) {
    throw new Error(
      `Colunas obrigatórias ausentes: ${colunasAusentes.join(", ")}.`
    );
  }

  const patrimonios: PatrimonioImportado[] = [];
  const codigosEncontrados = new Set<number>();
  const setoresEncontrados = new Set<string>();

  worksheet.eachRow((row, numeroLinha) => {
    if (numeroLinha === 1) return;

    const obterValor = (coluna: string): ExcelJS.CellValue =>
      cabecalhos[coluna]
        ? row.getCell(cabecalhos[coluna]).value
        : null;

    const codigoTexto = obterTexto(obterValor("cd_patrimonial"));
    const codigo = codigoTexto ? Number(codigoTexto) : null;

    const descricao = obterTexto(obterValor("descricao")) || null;
    const setor = obterTexto(obterValor("setor"));
    let situacao = obterTexto(obterValor("situacao"));
    let observacao = obterTexto(obterValor("observacao")) || null;

    const dataOriginal = obterValor("data_movimentacao");
    const dataMovimentacao = converterData(dataOriginal);

    const problemas: string[] = [];

    if (!codigo || !Number.isInteger(codigo) || codigo <= 0) {
      problemas.push("Código patrimonial inválido ou não informado.");
    } else if (codigosEncontrados.has(codigo)) {
      problemas.push("Código patrimonial repetido na própria planilha.");
    } else {
      codigosEncontrados.add(codigo);
    }
    
    if (!descricao) {
      problemas.push("Descrição não informada.");
    }

    if (!setor) {
      problemas.push("Setor não informado.");
    } else {
      setoresEncontrados.add(setor);
    }

    if (dataOriginal !== null && dataOriginal !== undefined && !dataMovimentacao) {
      problemas.push("Data de movimentação inválida.");
    }

    if (!situacao) {
      situacao = "Em uso";
    } else {
      const chaveSituacao = normalizarTexto(situacao);
    }

    patrimonios.push({
      linha: numeroLinha,
      cd_patrimonial: codigo,
      descricao,
      setor,
      situacao,
      data_movimentacao: dataMovimentacao,
      observacao,
      problemas,
    });
  });

  return {
    totalLinhas: patrimonios.length,
    totalValidas: patrimonios.filter((item) => item.problemas.length === 0).length,
    totalComErros: patrimonios.filter((item) => item.problemas.length > 0).length,
    setoresEncontrados: Array.from(setoresEncontrados),
    patrimonios,
  };
}


type GrupoSetorImportacao = {
  nomePlanilha: string;
  linhas: number[];
  encontrado: boolean;
  setorExistente: {
    id: number;
    nome: string;
  } | null;
};

export async function compararSetores(
  patrimonios: PatrimonioImportado[]
) {
  const setoresBanco = await prisma.setores.findMany({
    select: {
      id: true,
      nome: true
    },
    orderBy: {
      nome: "asc"
    }
  });

  const setoresIndexados = new Map(
    setoresBanco.map((setor) => [
      normalizarNomeSetor(setor.nome),
      setor
    ])
  );

  const grupos = new Map<string, GrupoSetorImportacao>();

  for (const patrimonio of patrimonios) {
    const nomeOriginal = patrimonio.setor.trim();

    if (!nomeOriginal) {
      continue;
    }

    const chave = normalizarNomeSetor(nomeOriginal);

    if (!grupos.has(chave)) {
      const setorExistente = setoresIndexados.get(chave);

      grupos.set(chave, {
        nomePlanilha: nomeOriginal,
        linhas: [],
        encontrado: Boolean(setorExistente),
        setorExistente: setorExistente
          ? {
              id: setorExistente.id,
              nome: setorExistente.nome
            }
          : null
      });
    }

    grupos.get(chave)!.linhas.push(patrimonio.linha);
  }

  const setoresEncontrados = Array.from(grupos.values())
    .filter((grupo) => grupo.encontrado);

  const setoresDesconhecidos = Array.from(grupos.values())
    .filter((grupo) => !grupo.encontrado);

  const patrimoniosSemSetor = patrimonios
    .filter((patrimonio) => !patrimonio.setor.trim())
    .map((patrimonio) => ({
      linha: patrimonio.linha,
      cd_patrimonial: patrimonio.cd_patrimonial
    }));

  return {
    setoresEncontrados,
    setoresDesconhecidos,
    patrimoniosSemSetor,

    setoresDisponiveis: setoresBanco
  };
}

export type DecisaoSetor = {
  nomePlanilha: string;
  acao: "CRIAR" | "ASSOCIAR" | "RENOMEAR";
  setorId?: number;
  nomeCorrigido?: string;
  nomeNovoSetor?: string;
};

export type DecisaoSemSetor = {
  linha: number;
  acao: "CRIAR" | "ASSOCIAR";
  setorId?: number;
  nomeNovoSetor?: string;
};

export type DecisoesImportacao = {
  decisoesSetores: DecisaoSetor[];
  decisoesSemSetor: DecisaoSemSetor[];
};
type SetorResolvido =
  | {
      tipo: "EXISTENTE";
      setorId: number;
      nome: string;
    }
  | {
      tipo: "CRIAR";
      nome: string;
    };

export type PatrimonioPreparado = PatrimonioImportado & {
  setorResolvido: SetorResolvido | null;
};

export async function prepararImportacao(
  patrimonios: PatrimonioImportado[],
  decisoes: DecisoesImportacao
) {
  const erros: string[] = [];

  const setoresBanco = await prisma.setores.findMany({
    select: {
      id: true,
      nome: true
    }
  });

  const setoresPorNome = new Map<
    string,
    typeof setoresBanco
  >();

  const setoresPorId = new Map(
    setoresBanco.map((setor) => [setor.id, setor])
  );

  for (const setor of setoresBanco) {
    const chave = normalizarNomeSetor(setor.nome);

    const encontrados = setoresPorNome.get(chave) ?? [];

    encontrados.push(setor);

    setoresPorNome.set(chave, encontrados);
  }

  const gruposSetores = new Map<
    string,
    {
      nome: string;
      linhas: number[];
    }
  >();

  for (const patrimonio of patrimonios) {
    if (!patrimonio.setor.trim()) continue;

    const chave = normalizarNomeSetor(patrimonio.setor);

    const grupo = gruposSetores.get(chave) ?? {
      nome: patrimonio.setor.trim(),
      linhas: []
    };

    grupo.linhas.push(patrimonio.linha);

    gruposSetores.set(chave, grupo);
  }

  const decisoesSetoresPorNome = new Map<
    string,
    DecisaoSetor
  >();

  for (const decisao of decisoes.decisoesSetores ?? []) {
    const chave = normalizarNomeSetor(decisao.nomePlanilha);

    if (decisoesSetoresPorNome.has(chave)) {
      erros.push(
        `O setor "${decisao.nomePlanilha}" recebeu mais de uma decisão.`
      );

      continue;
    }

    decisoesSetoresPorNome.set(chave, decisao);
  }

  const setoresParaCriar = new Map<string, string>();

  const setoresResolvidos = new Map<string, SetorResolvido>();

  function registrarNovoSetor(nome: string): SetorResolvido | null {
    const nomeLimpo = nome.trim();

    if (!nomeLimpo) {
      erros.push("O nome do novo setor não pode estar vazio.");
      return null;
    }

    const chave = normalizarNomeSetor(nomeLimpo);

    const existentes = setoresPorNome.get(chave) ?? [];

    if (existentes.length > 0) {
      erros.push(
        `O setor "${nomeLimpo}" já existe. Utilize a opção de associação.`
      );

      return null;
    }

    const nomeJaPlanejado = setoresParaCriar.get(chave);

    if (nomeJaPlanejado) {
      return {
        tipo: "CRIAR",
        nome: nomeJaPlanejado
      };
    }

    setoresParaCriar.set(chave, nomeLimpo);

    return {
      tipo: "CRIAR",
      nome: nomeLimpo
    };
  }

  for (const [chave, grupo] of gruposSetores) {
    const setoresExistentes = setoresPorNome.get(chave) ?? [];

    if (setoresExistentes.length > 1) {
      erros.push(
        `O nome "${grupo.nome}" corresponde a mais de um setor cadastrado.`
      );

      continue;
    }

if (setoresExistentes.length === 1) {
    const setor = setoresExistentes[0];

    if (!setor) {
        erros.push(
            `Não foi possível identificar o setor "${grupo.nome}".`
        );
        continue;
    }

    setoresResolvidos.set(chave, {
        tipo: "EXISTENTE",
        setorId: setor.id,
        nome: setor.nome
    });

    continue;
}

    const decisao = decisoesSetoresPorNome.get(chave);

    if (!decisao) {
      erros.push(
        `O setor "${grupo.nome}" ainda não recebeu uma decisão.`
      );

      continue;
    }

    if (decisao.acao === "CRIAR") {
      const novoSetor = registrarNovoSetor(
        decisao.nomeNovoSetor || grupo.nome
      );

      if (novoSetor) {
        setoresResolvidos.set(chave, novoSetor);
      }

      continue;
    }

    if (decisao.acao === "ASSOCIAR") {
      if (!decisao.setorId) {
        erros.push(
          `Selecione um setor existente para "${grupo.nome}".`
        );

        continue;
      }

      const setor = setoresPorId.get(decisao.setorId);

      if (!setor) {
        erros.push(
          `O setor de ID ${decisao.setorId} não foi encontrado.`
        );

        continue;
      }

      setoresResolvidos.set(chave, {
        tipo: "EXISTENTE",
        setorId: setor.id,
        nome: setor.nome
      });

      continue;
    }

    if (decisao.acao === "RENOMEAR") {
      if (!decisao.nomeCorrigido?.trim()) {
        erros.push(
          `Informe o nome corrigido para "${grupo.nome}".`
        );

        continue;
      }

      const nomeCorrigido = decisao.nomeCorrigido.trim();

      const chaveCorrigida = normalizarNomeSetor(nomeCorrigido);

      const correspondencias =
        setoresPorNome.get(chaveCorrigida) ?? [];

      if (correspondencias.length === 0) {
        erros.push(
          `O nome corrigido "${nomeCorrigido}" não corresponde a um setor existente. Para cadastrá-lo, envie a decisão CRIAR com esse nome.`
        );

        continue;
      }

      if (correspondencias.length > 1) {
        erros.push(
          `O nome corrigido "${nomeCorrigido}" corresponde a mais de um setor.`
        );

        continue;
      }

      const setor = correspondencias[0];

        if (!setor) {
            erros.push(
                `Não foi possível identificar o setor com nome "${nomeCorrigido}".`
            );
            continue;
        }

        setoresResolvidos.set(chave, {
            tipo: "EXISTENTE",
            setorId: setor.id,
            nome: setor.nome
        });
    }
  }

  for (const chave of decisoesSetoresPorNome.keys()) {
    if (!gruposSetores.has(chave)) {
      erros.push(
        `Foi enviada uma decisão para um setor que não existe na planilha: "${decisoesSetoresPorNome.get(chave)?.nomePlanilha}".`
      );
    }
  }

  const decisoesSemSetorPorLinha = new Map<
    number,
    DecisaoSemSetor
  >();

  for (const decisao of decisoes.decisoesSemSetor ?? []) {
    if (decisoesSemSetorPorLinha.has(decisao.linha)) {
      erros.push(
        `A linha ${decisao.linha} recebeu mais de uma decisão.`
      );

      continue;
    }

    decisoesSemSetorPorLinha.set(decisao.linha, decisao);
  }

  const linhasSemSetor = new Set(
    patrimonios
      .filter((p) => !p.setor.trim())
      .map((p) => p.linha)
  );

  for (const linha of decisoesSemSetorPorLinha.keys()) {
    if (!linhasSemSetor.has(linha)) {
      erros.push(
        `A linha ${linha} não possui setor vazio na planilha.`
      );
    }
  }

  const setoresResolvidosPorLinha = new Map<
    number,
    SetorResolvido
  >();

  for (const patrimonio of patrimonios) {
    if (patrimonio.setor.trim()) continue;

    const decisao = decisoesSemSetorPorLinha.get(
      patrimonio.linha
    );

    if (!decisao) {
      erros.push(
        `O patrimônio da linha ${patrimonio.linha} ainda não recebeu um setor.`
      );

      continue;
    }

    if (decisao.acao === "ASSOCIAR") {
      if (!decisao.setorId) {
        erros.push(
          `Selecione um setor para o patrimônio da linha ${patrimonio.linha}.`
        );

        continue;
      }

      const setor = setoresPorId.get(decisao.setorId);

      if (!setor) {
        erros.push(
          `O setor de ID ${decisao.setorId} não foi encontrado.`
        );

        continue;
      }

      setoresResolvidosPorLinha.set(patrimonio.linha, {
        tipo: "EXISTENTE",
        setorId: setor.id,
        nome: setor.nome
      });

      continue;
    }

    if (decisao.acao === "CRIAR") {
      const novoSetor = registrarNovoSetor(
        decisao.nomeNovoSetor || ""
      );

      if (novoSetor) {
        setoresResolvidosPorLinha.set(
          patrimonio.linha,
          novoSetor
        );
      }
    }
  }

  const patrimoniosPreparados: PatrimonioPreparado[] =
    patrimonios.map((patrimonio) => {
      const setorResolvido = patrimonio.setor.trim()
        ? setoresResolvidos.get(
            normalizarNomeSetor(patrimonio.setor)
          ) ?? null
        : setoresResolvidosPorLinha.get(
            patrimonio.linha
          ) ?? null;

      if (patrimonio.problemas.length > 0) {
        erros.push(
          `O patrimônio da linha ${patrimonio.linha} possui problemas: ${patrimonio.problemas.join(", ")}`
        );
      }

      return {
        ...patrimonio,
        setorResolvido
      };
    });

  return {
    prontoParaImportar: erros.length === 0,
    erros,
    resumo: {
      totalPatrimonios: patrimoniosPreparados.length,
      totalSetoresParaCriar: setoresParaCriar.size,
      totalErros: erros.length
    },
    setoresParaCriar: Array.from(
      setoresParaCriar.values()
    ),
    patrimonios: patrimoniosPreparados
  };
}