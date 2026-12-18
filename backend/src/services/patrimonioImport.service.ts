import ExcelJS from "exceljs";
import { Buffer } from "node:buffer";
import { prisma } from "../config/database.js";
import { randomUUID } from "node:crypto";

export type PatrimonioImportado = {
  linha: number;
  cd_patrimonial: number | null;
  descricao: string | null;
  setor: string;
  situacao: string;
  data_movimentacao: Date | null;
  observacao: string | null;
  problemas: string[];
  codigoExistente?: boolean;
  codigoSugerido?: number | null;
};

export type DecisaoCodigo = {
  linha: number;
  cd_patrimonial: number;
};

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
  correcoesCodigos?: DecisaoCodigo[];
  decisoesSetores: DecisaoSetor[];
  decisoesSemSetor: DecisaoSemSetor[];
};

type SetorRegistro = {
  id: number;
  nome: string;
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

type GrupoSetor = {
  nome: string;
  linhas: number[];
};

// --- Helpers de formatação e leitura de Excel ---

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
  return normalizarTexto(valor).replace(/\s+/g, "_").replace(/-/g, "_");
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
    const data = new Date(Date.UTC(1899, 11, 30) + valor * 24 * 60 * 60 * 1000);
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

function mapearCabecalhos(worksheet: ExcelJS.Worksheet): Record<string, number> {
  const cabecalhos: Record<string, number> = {};

  worksheet.getRow(1).eachCell((cell, columnNumber) => {
    const nome = normalizarCabecalho(obterTexto(cell.value));
    if (nome) {
      cabecalhos[nome] = columnNumber;
    }
  });

  const obrigatorias = ["cd_patrimonial", "setor"];
  const ausentes = obrigatorias.filter((coluna) => !cabecalhos[coluna]);

  if (ausentes.length > 0) {
    throw new Error(`Colunas obrigatórias ausentes: ${ausentes.join(", ")}.`);
  }

  return cabecalhos;
}

function validarLinhaPatrimonio(
  numeroLinha: number,
  row: ExcelJS.Row,
  cabecalhos: Record<string, number>,
  codigosEncontrados: Set<number>,
  setoresEncontrados: Set<string>
): PatrimonioImportado {
  const obterValor = (coluna: string): ExcelJS.CellValue =>
    cabecalhos[coluna] ? row.getCell(cabecalhos[coluna]).value : null;

  const codigoTexto = obterTexto(obterValor("cd_patrimonial"));
  const codigo = codigoTexto ? Number(codigoTexto) : null;

  const descricao = obterTexto(obterValor("descricao")) || null;
  const setor = obterTexto(obterValor("setor"));
  const situacao = obterTexto(obterValor("situacao")) || "Em uso";
  const observacao = obterTexto(obterValor("observacao")) || null;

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

  return {
    linha: numeroLinha,
    cd_patrimonial: codigo,
    descricao,
    setor,
    situacao,
    data_movimentacao: dataMovimentacao,
    observacao,
    problemas,
  };
}

async function verificarCodigosExistentes(
  patrimonios: PatrimonioImportado[]
) {
  const codigos = [
    ...new Set(
      patrimonios
        .map((patrimonio) => patrimonio.cd_patrimonial)
        .filter(
          (codigo): codigo is number =>
            codigo !== null &&
            Number.isInteger(codigo) &&
            codigo > 0
        )
    ),
  ];

  if (codigos.length === 0) {
    return;
  }

  const existentes = await prisma.patrimonios.findMany({
    where: {
      cd_patrimonial: {
        in: codigos,
      },
    },
    select: {
      cd_patrimonial: true,
    },
  });

  const codigosExistentes = new Set(
    existentes.map((patrimonio) => patrimonio.cd_patrimonial)
  );

  for (const patrimonio of patrimonios) {
    if (
      patrimonio.cd_patrimonial !== null &&
      codigosExistentes.has(patrimonio.cd_patrimonial)
    ) {
      patrimonio.codigoExistente = true;

      const mensagem = "Código patrimonial já cadastrado no sistema.";

      if (!patrimonio.problemas.includes(mensagem)) {
        patrimonio.problemas.push(mensagem);
      }
    } else {
      patrimonio.codigoExistente = false;
    }
  }
}


export async function analisarPlanilha(buffer: Buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);

  const worksheet = workbook.worksheets[0];

  if (!worksheet) {
    throw new Error("A planilha não possui nenhuma aba.");
  }

  const cabecalhos = mapearCabecalhos(worksheet);
  const patrimonios: PatrimonioImportado[] = [];
  const codigosEncontrados = new Set<number>();
  const setoresEncontrados = new Set<string>();

  worksheet.eachRow((row, numeroLinha) => {
    if (numeroLinha === 1) return;

    patrimonios.push(
      validarLinhaPatrimonio(
        numeroLinha,
        row,
        cabecalhos,
        codigosEncontrados,
        setoresEncontrados
      )
    );
  });

  // Verifica os códigos originais no banco.
await verificarCodigosExistentes(patrimonios);

// Calcula sugestões sem alterar os códigos originais do preview.
const patrimoniosParaSugestao = patrimonios.map((patrimonio) => ({
  ...patrimonio,
  problemas: [...patrimonio.problemas],
}));

const errosSugestoes: string[] = [];

const patrimoniosComSugestoes = await validarCodigosImportacao(
  patrimoniosParaSugestao,
  [],
  errosSugestoes
);

const sugestoesPorLinha = new Map(
  patrimoniosComSugestoes.map((patrimonio) => [
    patrimonio.linha,
    patrimonio.codigoSugerido ?? null,
  ])
);

for (const patrimonio of patrimonios) {
  patrimonio.codigoSugerido =
    sugestoesPorLinha.get(patrimonio.linha) ?? null;
}

  return {
    totalLinhas: patrimonios.length,
    totalValidas: patrimonios.filter(
      (item) => item.problemas.length === 0
    ).length,
    totalComErros: patrimonios.filter(
      (item) => item.problemas.length > 0
    ).length,
    setoresEncontrados: Array.from(setoresEncontrados),
    patrimonios,
  };
}

// --- Helpers de setores e importação ---

function agruparSetoresPlanilha(
  patrimonios: PatrimonioImportado[]
): Map<string, GrupoSetor> {
  const grupos = new Map<string, GrupoSetor>();

  for (const patrimonio of patrimonios) {
    const nomeOriginal = patrimonio.setor.trim();
    if (!nomeOriginal) continue;

    const chave = normalizarNomeSetor(nomeOriginal);
    const grupo = grupos.get(chave) ?? { nome: nomeOriginal, linhas: [] };
    grupo.linhas.push(patrimonio.linha);
    grupos.set(chave, grupo);
  }

  return grupos;
}

function indexarSetoresBanco(setoresBanco: SetorRegistro[]) {
  const porNome = new Map<string, SetorRegistro[]>();
  const porId = new Map<number, SetorRegistro>();

  for (const setor of setoresBanco) {
    porId.set(setor.id, setor);

    const chave = normalizarNomeSetor(setor.nome);
    const lista = porNome.get(chave) ?? [];
    lista.push(setor);
    porNome.set(chave, lista);
  }

  return { porNome, porId };
}

export async function compararSetores(patrimonios: PatrimonioImportado[]) {
  const setoresBanco = await prisma.setores.findMany({
    select: { id: true, nome: true },
    orderBy: { nome: "asc" },
  });

  const { porNome: setoresIndexados } = indexarSetoresBanco(setoresBanco);
  const gruposPlanilha = agruparSetoresPlanilha(patrimonios);

  const gruposFormatados = Array.from(gruposPlanilha.entries()).map(
    ([chave, grupo]) => {
      const correspondentes = setoresIndexados.get(chave) ?? [];
      const setorExistente = correspondentes[0] ?? null;

      return {
        nomePlanilha: grupo.nome,
        linhas: grupo.linhas,
        encontrado: Boolean(setorExistente),
        setorExistente: setorExistente
          ? { id: setorExistente.id, nome: setorExistente.nome }
          : null,
      };
    }
  );

  const patrimoniosSemSetor = patrimonios
    .filter((patrimonio) => !patrimonio.setor.trim())
    .map((patrimonio) => ({
      linha: patrimonio.linha,
      cd_patrimonial: patrimonio.cd_patrimonial,
    }));

  return {
    setoresEncontrados: gruposFormatados.filter((g) => g.encontrado),
    setoresDesconhecidos: gruposFormatados.filter((g) => !g.encontrado),
    patrimoniosSemSetor,
    setoresDisponiveis: setoresBanco,
  };
}

function criarResolvedorSetores(
  setoresPorNome: Map<string, SetorRegistro[]>,
  setoresPorId: Map<number, SetorRegistro>,
  erros: string[]
) {
  const setoresParaCriar = new Map<string, string>();

  function registrarNovoSetor(nome: string): SetorResolvido | null {
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      erros.push("O nome do novo setor não pode estar vazio.");
      return null;
    }

    const chave = normalizarNomeSetor(nomeLimpo);
    if ((setoresPorNome.get(chave) ?? []).length > 0) {
      erros.push(
        `O setor "${nomeLimpo}" já existe. Utilize a opção de associação.`
      );
      return null;
    }

    const planejado = setoresParaCriar.get(chave);
    if (planejado) {
      return { tipo: "CRIAR", nome: planejado };
    }

    setoresParaCriar.set(chave, nomeLimpo);
    return { tipo: "CRIAR", nome: nomeLimpo };
  }

  function resolverPorId(
    setorId: number | undefined,
    mensagemAusente: string
  ): SetorResolvido | null {
    if (!setorId) {
      erros.push(mensagemAusente);
      return null;
    }

    const setor = setoresPorId.get(setorId);
    if (!setor) {
      erros.push(`O setor de ID ${setorId} não foi encontrado.`);
      return null;
    }

    return { tipo: "EXISTENTE", setorId: setor.id, nome: setor.nome };
  }

  function resolverSetorUnicoPorNome(
    nome: string,
    mensagens: {
      naoEncontrado: string;
      ambiguo: string;
      indefinido: string;
    }
  ): SetorResolvido | null {
    const chave = normalizarNomeSetor(nome);
    const correspondentes = setoresPorNome.get(chave) ?? [];

    if (correspondentes.length === 0) {
      erros.push(mensagens.naoEncontrado);
      return null;
    }
    if (correspondentes.length > 1) {
      erros.push(mensagens.ambiguo);
      return null;
    }

    const setor = correspondentes[0];
    if (!setor) {
      erros.push(mensagens.indefinido);
      return null;
    }

    return { tipo: "EXISTENTE", setorId: setor.id, nome: setor.nome };
  }

  return {
    setoresParaCriar,
    registrarNovoSetor,
    resolverPorId,
    resolverSetorUnicoPorNome,
  };
}

function resolverDecisoesDeSetores(
  gruposSetores: Map<string, GrupoSetor>,
  decisoesSetores: DecisaoSetor[],
  setoresPorNome: Map<string, SetorRegistro[]>,
  helpers: ReturnType<typeof criarResolvedorSetores>,
  erros: string[]
): Map<string, SetorResolvido> {
  const decisoesPorNome = new Map<string, DecisaoSetor>();

  for (const decisao of decisoesSetores ?? []) {
    const chave = normalizarNomeSetor(decisao.nomePlanilha);
    if (decisoesPorNome.has(chave)) {
      erros.push(
        `O setor "${decisao.nomePlanilha}" recebeu mais de uma decisão.`
      );
      continue;
    }
    decisoesPorNome.set(chave, decisao);
  }

  for (const chave of decisoesPorNome.keys()) {
    if (!gruposSetores.has(chave)) {
      erros.push(
        `Foi enviada uma decisão para um setor que não existe na planilha: "${decisoesPorNome.get(chave)?.nomePlanilha}".`
      );
    }
  }

  const resolvidos = new Map<string, SetorResolvido>();

  for (const [chave, grupo] of gruposSetores) {
    const existentes = setoresPorNome.get(chave) ?? [];

    if (existentes.length > 1) {
      erros.push(
        `O nome "${grupo.nome}" corresponde a mais de um setor cadastrado.`
      );
      continue;
    }

    if (existentes.length === 1) {
      const setor = existentes[0];
      if (!setor) {
        erros.push(`Não foi possível identificar o setor "${grupo.nome}".`);
        continue;
      }
      resolvidos.set(chave, {
        tipo: "EXISTENTE",
        setorId: setor.id,
        nome: setor.nome,
      });
      continue;
    }

    const decisao = decisoesPorNome.get(chave);
    if (!decisao) {
      erros.push(`O setor "${grupo.nome}" ainda não recebeu uma decisão.`);
      continue;
    }

    if (decisao.acao === "CRIAR") {
      const novo = helpers.registrarNovoSetor(
        decisao.nomeNovoSetor || grupo.nome
      );
      if (novo) resolvidos.set(chave, novo);
      continue;
    }

    if (decisao.acao === "ASSOCIAR") {
      const associado = helpers.resolverPorId(
        decisao.setorId,
        `Selecione um setor existente para "${grupo.nome}".`
      );
      if (associado) resolvidos.set(chave, associado);
      continue;
    }

    if (decisao.acao === "RENOMEAR") {
      if (!decisao.nomeCorrigido?.trim()) {
        erros.push(`Informe o nome corrigido para "${grupo.nome}".`);
        continue;
      }

      const nomeCorrigido = decisao.nomeCorrigido.trim();
      const renomeado = helpers.resolverSetorUnicoPorNome(nomeCorrigido, {
        naoEncontrado: `O nome corrigido "${nomeCorrigido}" não corresponde a um setor existente. Para cadastrá-lo, envie a decisão CRIAR com esse nome.`,
        ambiguo: `O nome corrigido "${nomeCorrigido}" corresponde a mais de um setor.`,
        indefinido: `Não foi possível identificar o setor com nome "${nomeCorrigido}".`,
      });
      if (renomeado) resolvidos.set(chave, renomeado);
    }
  }

  return resolvidos;
}

function resolverDecisoesSemSetor(
  patrimonios: PatrimonioImportado[],
  decisoesSemSetor: DecisaoSemSetor[],
  helpers: ReturnType<typeof criarResolvedorSetores>,
  erros: string[]
): Map<number, SetorResolvido> {
  const decisoesPorLinha = new Map<number, DecisaoSemSetor>();

  for (const decisao of decisoesSemSetor ?? []) {
    if (decisoesPorLinha.has(decisao.linha)) {
      erros.push(`A linha ${decisao.linha} recebeu mais de uma decisão.`);
      continue;
    }
    decisoesPorLinha.set(decisao.linha, decisao);
  }

  const linhasSemSetor = new Set(
    patrimonios.filter((p) => !p.setor.trim()).map((p) => p.linha)
  );

  for (const linha of decisoesPorLinha.keys()) {
    if (!linhasSemSetor.has(linha)) {
      erros.push(`A linha ${linha} não possui setor vazio na planilha.`);
    }
  }

  const resolvidosPorLinha = new Map<number, SetorResolvido>();

  for (const patrimonio of patrimonios) {
    if (patrimonio.setor.trim()) continue;

    const decisao = decisoesPorLinha.get(patrimonio.linha);
    if (!decisao) {
      erros.push(
        `O patrimônio da linha ${patrimonio.linha} ainda não recebeu um setor.`
      );
      continue;
    }

    if (decisao.acao === "ASSOCIAR") {
      const associado = helpers.resolverPorId(
        decisao.setorId,
        `Selecione um setor para o patrimônio da linha ${patrimonio.linha}.`
      );
      if (associado) resolvidosPorLinha.set(patrimonio.linha, associado);
      continue;
    }

    if (decisao.acao === "CRIAR") {
      const novo = helpers.registrarNovoSetor(decisao.nomeNovoSetor || "");
      if (novo) resolvidosPorLinha.set(patrimonio.linha, novo);
    }
  }

  return resolvidosPorLinha;
}


async function validarCodigosImportacao(
  patrimonios: PatrimonioImportado[],
  correcoes: DecisaoCodigo[],
  erros: string[]
): Promise<PatrimonioImportado[]> {
  const decisoesPorLinha = new Map<number, DecisaoCodigo>();

  for (const decisao of correcoes ?? []) {
    if (decisoesPorLinha.has(decisao.linha)) {
      erros.push(
        `A linha ${decisao.linha} recebeu mais de uma correção de código.`
      );
      continue;
    }

    decisoesPorLinha.set(decisao.linha, decisao);
  }

  const linhasExistentes = new Set(
    patrimonios.map((patrimonio) => patrimonio.linha)
  );

  for (const linha of decisoesPorLinha.keys()) {
    if (!linhasExistentes.has(linha)) {
      erros.push(
        `Foi enviada uma correção para uma linha inexistente: ${linha}.`
      );
    }
  }

  const mensagensCodigo = [
    "Código patrimonial inválido ou não informado.",
    "Código patrimonial repetido na própria planilha.",
    "Código patrimonial já cadastrado no sistema.",
  ];

  // Identifica os códigos que vieram de correções manuais.
  const codigosManuais = patrimonios.map((patrimonio) => {
    const decisao = decisoesPorLinha.get(patrimonio.linha);

    return {
      linha: patrimonio.linha,
      codigo: decisao?.cd_patrimonial ?? null,
      manual: Boolean(decisao),
    };
  });

  // Busca os códigos originais e manuais que são numericamente válidos.
  const codigosParaConsultar = [
    ...new Set(
      [
        ...patrimonios.map((p) => p.cd_patrimonial),
        ...codigosManuais.map((p) => p.codigo),
      ].filter(
        (codigo): codigo is number =>
          codigo !== null &&
          Number.isInteger(codigo) &&
          codigo > 0
      )
    ),
  ];

  const [existentes, maiorCodigo] = await Promise.all([
    codigosParaConsultar.length > 0
      ? prisma.patrimonios.findMany({
          where: {
            cd_patrimonial: {
              in: codigosParaConsultar,
            },
          },
          select: {
            cd_patrimonial: true,
          },
        })
      : Promise.resolve([]),

    prisma.patrimonios.aggregate({
      _max: {
        cd_patrimonial: true,
      },
    }),
  ]);

  const codigosExistentes = new Set(
    existentes.map((p) => p.cd_patrimonial)
  );

  // Códigos manuais têm prioridade e não serão substituídos automaticamente.
  const codigosManuaisValidos = codigosManuais
    .filter(
      (item) =>
        item.manual &&
        item.codigo !== null &&
        Number.isInteger(item.codigo) &&
        item.codigo > 0
    )
    .map((item) => item.codigo as number);

  const contagemManuais = new Map<number, number>();

  for (const codigo of codigosManuaisValidos) {
    contagemManuais.set(
      codigo,
      (contagemManuais.get(codigo) ?? 0) + 1
    );
  }

  const codigosReservados = new Set(codigosManuaisValidos);
  const codigosUtilizados = new Set<number>(codigosManuaisValidos);

  let proximoCodigo = (maiorCodigo._max.cd_patrimonial ?? 0) + 1;

  function gerarProximoCodigo(): number {
    while (
      codigosUtilizados.has(proximoCodigo) ||
      codigosExistentes.has(proximoCodigo)
    ) {
      proximoCodigo++;
    }

    const codigo = proximoCodigo;

    codigosUtilizados.add(codigo);
    proximoCodigo++;

    return codigo;
  }

  const preparados: PatrimonioImportado[] = patrimonios.map(
    (patrimonio) => {
      const decisao = decisoesPorLinha.get(patrimonio.linha);
      const codigoOriginal = patrimonio.cd_patrimonial;

      const codigoInformado = decisao
        ? decisao.cd_patrimonial
        : codigoOriginal;

      const problemas = patrimonio.problemas.filter(
        (problema) => !mensagensCodigo.includes(problema)
      );

      const codigoValido =
        codigoInformado !== null &&
        Number.isInteger(codigoInformado) &&
        codigoInformado > 0;

      // Correção manual: mantém o valor informado e valida conflitos.
      if (decisao) {
        if (!codigoValido) {
          problemas.push("Código patrimonial inválido ou não informado.");

          return {
            ...patrimonio,
            cd_patrimonial: codigoInformado,
            codigoSugerido: null,
            codigoExistente: false,
            problemas,
          };
        }

        if ((contagemManuais.get(codigoInformado) ?? 0) > 1) {
          problemas.push(
            "Código patrimonial repetido na própria planilha."
          );
        }

        if (codigosExistentes.has(codigoInformado)) {
          problemas.push(
            "Código patrimonial já cadastrado no sistema."
          );
        }

        return {
          ...patrimonio,
          cd_patrimonial: codigoInformado,
          codigoSugerido: null,
          codigoExistente: codigosExistentes.has(codigoInformado),
          problemas,
        };
      }

      // Sem correção manual: preserva o código original quando possível.
      const codigoOriginalValido =
        codigoOriginal !== null &&
        Number.isInteger(codigoOriginal) &&
        codigoOriginal > 0;

      const codigoDisponivel =
        codigoOriginalValido &&
        !codigosExistentes.has(codigoOriginal) &&
        !codigosReservados.has(codigoOriginal) &&
        !codigosUtilizados.has(codigoOriginal);

      if (codigoDisponivel) {
        codigosUtilizados.add(codigoOriginal);

        return {
          ...patrimonio,
          cd_patrimonial: codigoOriginal,
          codigoSugerido: null,
          codigoExistente: false,
          problemas,
        };
      }

      // Código ausente, inválido, duplicado ou já cadastrado:
      // gera um novo código sequencial.
      const codigoGerado = gerarProximoCodigo();

      return {
        ...patrimonio,
        cd_patrimonial: codigoGerado,
        codigoSugerido: codigoGerado,
        codigoExistente: false,
        problemas,
      };
    }
  );

  return preparados;
}


export async function prepararImportacao(
  patrimonios: PatrimonioImportado[],
  decisoes: DecisoesImportacao
) {
  const erros: string[] = [];
  const patrimoniosValidados = await validarCodigosImportacao(
    patrimonios,
    decisoes.correcoesCodigos ?? [],
    erros
  );

  const setoresBanco = await prisma.setores.findMany({
    select: { id: true, nome: true },
  });

  const { porNome: setoresPorNome, porId: setoresPorId } =
    indexarSetoresBanco(setoresBanco);
  const gruposSetores = agruparSetoresPlanilha(patrimoniosValidados);
  const helpers = criarResolvedorSetores(setoresPorNome, setoresPorId, erros);

  const setoresResolvidos = resolverDecisoesDeSetores(
    gruposSetores,
    decisoes.decisoesSetores,
    setoresPorNome,
    helpers,
    erros
  );

  const setoresResolvidosPorLinha = resolverDecisoesSemSetor(
    patrimoniosValidados,
    decisoes.decisoesSemSetor,
    helpers,
    erros
  );

  const patrimoniosPreparados: PatrimonioPreparado[] = patrimoniosValidados.map(
  (patrimonio) => {
    const setorResolvido = patrimonio.setor.trim()
      ? setoresResolvidos.get(normalizarNomeSetor(patrimonio.setor)) ?? null
      : setoresResolvidosPorLinha.get(patrimonio.linha) ?? null;

    const problemasPendentes = patrimonio.problemas.filter((problema) => {
      if (
        problema === "Setor não informado." &&
        setorResolvido !== null
      ) {
        return false;
      }

      return true;
    });

    for (const problema of problemasPendentes) {
  erros.push(
    `Patrimônio "${patrimonio.descricao || "Sem descrição"}" (linha ${patrimonio.linha}): ${problema}`
  );
}

    return {
      ...patrimonio,
      setorResolvido,
    };
  }
);

  return {
    prontoParaImportar: erros.length === 0,
    erros,
    resumo: {
      totalPatrimonios: patrimoniosPreparados.length,
      totalSetoresParaCriar: helpers.setoresParaCriar.size,
      totalErros: erros.length,
    },
    setoresParaCriar: Array.from(helpers.setoresParaCriar.values()),
    patrimonios: patrimoniosPreparados,
  };
}

export async function confirmarImportacao(
  patrimonios: PatrimonioImportado[],
  decisoes: DecisoesImportacao,
  userId: number
) {
  const preparacao = await prepararImportacao(
    patrimonios, 
    decisoes
  );

  if (!preparacao.prontoParaImportar) {
    return {
      sucesso: false,
      message: "Existem pendências que impedem a importação.",
      erros: preparacao.erros,
    };
  }
  
  return prisma.$transaction(async (tx) => {
    const codigos = preparacao.patrimonios.map(
      (p) => p.cd_patrimonial!
    );

    const codigosExistentes = await tx.patrimonios.findMany({
      where: {
        cd_patrimonial: {
          in: codigos,
        },
      },
      select: {
        cd_patrimonial: true,
      },
    });

    if (codigosExistentes.length > 0) {
      const lista = codigosExistentes.map((p) => p.cd_patrimonial).join(", ");

      throw new Error(`Os seguintes códigos patrimoniais já estão cadastrados: ${lista}.`);
    }
    const setoresBanco = await tx.setores.findMany({
      select: {
        id: true,
        nome: true,
      },
    });

    const setoresPorId = new Map(
      setoresBanco.map((setor) => [setor.id, setor])
    );

    const setoresPorNome = new Map(
      setoresBanco.map((setor) => [
        normalizarNomeSetor(setor.nome),
        setor,
      ])
    );

    const setoresResolvidos = new Map<string, number>();

    for (const nome of preparacao.setoresParaCriar) {
      const chave = normalizarNomeSetor(nome);

      let setor = setoresPorNome.get(chave);

      if(!setor) {
        setor = await tx.setores.create({
          data: {
            nome,
          },
        });

        setoresPorNome.set(chave, setor);
    
      }

      setoresResolvidos.set(chave, setor.id);

    }

    for (const patrimonio of preparacao.patrimonios) {
      const resolvido = patrimonio.setorResolvido;

      if(!resolvido) {
        throw new Error(
          `O patrimônio da linha ${patrimonio.linha} não possui setor resolvido.`
        );
      }

      if (resolvido.tipo === "EXISTENTE") {
        if (!setoresPorId.has(resolvido.setorId)) {
          throw new Error(
            `O setor da linha ${patrimonio.linha} não existe mais no banco`
          );
        }
      } else {
        const chave = normalizarNomeSetor(resolvido.nome);

        if (!setoresResolvidos.has(chave)) {
          throw new Error(
            `Não foi possivel resolver o setor "${resolvido.nome}".`
          );
        }
      }
    }

    let totalImportado = 0;

    for (const patrimonio of preparacao.patrimonios) {
      const resolvido = patrimonio.setorResolvido!;

      const setorId = resolvido.tipo === "EXISTENTE" ? resolvido.setorId : setoresResolvidos.get(normalizarNomeSetor(resolvido.nome));

      if (!setorId) {
        throw new Error(
          `Não foi possível identificar o setor do patrimônio da linha ${patrimonio.linha}.`
        );
      }

      if (
        patrimonio.cd_patrimonial === null || !patrimonio.descricao?.trim()
      ) {
        throw new Error(`O patrimonio da linha ${patrimonio.linha} possui código ou descrição inválidos.`);
      }

      const novoPatrimonio = await tx.patrimonios.create({
        data: {
          cd_patrimonial: patrimonio.cd_patrimonial,
          public_id: randomUUID(),
          descricao: patrimonio.descricao,
          setor_id: setorId,
          data_movimentacao: patrimonio.data_movimentacao,
          situacao: patrimonio.situacao,
          observacao: patrimonio.observacao,
        },
      });

      await tx.historico.create({
        data: {
          patrimonio_id: novoPatrimonio.id,
          user_id: userId,
          acao: "CADASTRO",
          data_acao: new Date(),
          observacao: "Patrimônio cadastrado por importação de planilha.",
        },
      });

      totalImportado++;
    }

        return {
      sucesso: true,
      message: "Importação concluída com sucesso.",
      resumo: {
        totalImportado,
        totalSetoresCriados: preparacao.setoresParaCriar.length,
      },
    };
  }, {
    timeout: 30000,
    maxWait: 120000,
  });
}