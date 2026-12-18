
"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";

import { patrimonioService } from "@/services/patrimonio.service";

import type {
  PreviewImportacaoResponse,
  DecisaoCodigo,
  DecisaoSetor,
  DecisaoSemSetor,
  DecisoesImportacao,
  PrepareImportacaoResponse,
  ConfirmImportacaoResponse,
} from "@/types/patrimonio.types";

export default function ImportarPatrimoniosLotePage() {
  const router = useRouter();

  const [codigosSugeridosAplicados, setCodigosSugeridosAplicados] =
    useState<Set<number>>(new Set());

  const [arquivo, setArquivo] = useState<File | null>(null);

  const [preview, setPreview] =
    useState<PreviewImportacaoResponse | null>(null);

  const [correcoesCodigos, setCorrecoesCodigos] =
    useState<Record<number, string>>({});
  const [linhasCodigosEditados, setLinhasCodigosEditados] =
    useState<Set<number>>(new Set());

  const [decisoesSetores, setDecisoesSetores] =
    useState<DecisaoSetor[]>([]);

  const [decisoesSemSetor, setDecisoesSemSetor] =
    useState<DecisaoSemSetor[]>([]);

  const [preparacao, setPreparacao] =
    useState<PrepareImportacaoResponse | null>(null);

  const [confirmacao, setConfirmacao] =
    useState<ConfirmImportacaoResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  async function handlePreview() {
    if (!arquivo) {
      setErro("Selecione uma planilha para continuar.");
      return;
    }

    setLoading(true);
    setErro("");
    setPreview(null);
    setPreparacao(null);
    setConfirmacao(null);

    try {
      const resultado =
        await patrimonioService.previewImport(arquivo);

      setPreview(resultado);
      
      setCodigosSugeridosAplicados(new Set());
      setLinhasCodigosEditados(new Set());
      setDecisoesSetores([]);
      setDecisoesSemSetor([]);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível analisar a planilha."
      );
    } finally {
      setLoading(false);
    }
  }

function atualizarCodigo(linha: number, codigo: string) {
  setCorrecoesCodigos((atuais) => ({
    ...atuais,
    [linha]: codigo,
  }));

  setLinhasCodigosEditados((atuais) => {
    const novasLinhas = new Set(atuais);
    novasLinhas.add(linha);
    return novasLinhas;
  });

  setPreparacao(null);
  setConfirmacao(null);
  setErro("");
}

  function atualizarDecisaoSetor(
    nomePlanilha: string,
    decisao: Partial<DecisaoSetor>
  ) {
    setDecisoesSetores((atuais) => {
      const existente = atuais.find(
        (item) => item.nomePlanilha === nomePlanilha
      );

      if (existente) {
        return atuais.map((item) =>
          item.nomePlanilha === nomePlanilha
            ? { ...item, ...decisao }
            : item
        );
      }

      return [
        ...atuais,
        {
          nomePlanilha,
          acao: "CRIAR",
          ...decisao,
        } as DecisaoSetor,
      ];
    });

    setPreparacao(null);
  }

  function atualizarDecisaoSemSetor(
    linha: number,
    decisao: Partial<DecisaoSemSetor>
  ) {
    setDecisoesSemSetor((atuais) => {
      const existente = atuais.find(
        (item) => item.linha === linha
      );

      if (existente) {
        return atuais.map((item) =>
          item.linha === linha
            ? { ...item, ...decisao }
            : item
        );
      }

      return [
        ...atuais,
        {
          linha,
          acao: "CRIAR",
          ...decisao,
        } as DecisaoSemSetor,
      ];
    });

    setPreparacao(null);
  }


function obterCorrecoesCodigos(): DecisaoCodigo[] | null {
  const correcoes: DecisaoCodigo[] = [];

  for (const linha of linhasCodigosEditados) {
    const valor = correcoesCodigos[linha] ?? "";
    const codigo = Number(valor);

    const patrimonio = preview?.patrimonios.find(
      (item) => item.linha === linha
    );

    if (
      !valor.trim() ||
      !Number.isInteger(codigo) ||
      codigo <= 0
    ) {
      setErro(
        `Informe um código patrimonial válido para "${patrimonio?.descricao || "Sem descrição"}" (linha ${linha}).`
      );

      return null;
    }

    correcoes.push({
      linha,
      cd_patrimonial: codigo,
    });
  }

  return correcoes;
}

  function validarDecisoes(): string | null {
    if (!preview) return "Analise a planilha primeiro.";

    for (const setor of preview.setoresDesconhecidos) {
      const decisao = decisoesSetores.find(
        (item) => item.nomePlanilha === setor.nomePlanilha
      );

      if (!decisao) {
        return `Defina o que fazer com o setor "${setor.nomePlanilha}".`;
      }

      if (
        decisao.acao === "ASSOCIAR" &&
        !decisao.setorId
      ) {
        return `Selecione um setor para associar a "${setor.nomePlanilha}".`;
      }

      if (
        decisao.acao === "CRIAR" &&
        !decisao.nomeNovoSetor?.trim()
      ) {
        return `Informe o nome do novo setor para "${setor.nomePlanilha}".`;
      }

      if (
        decisao.acao === "RENOMEAR" &&
        !decisao.nomeCorrigido?.trim()
      ) {
        return `Informe o nome correto do setor "${setor.nomePlanilha}".`;
      }
    }

    for (const patrimonio of preview.patrimoniosSemSetor) {
      const decisao = decisoesSemSetor.find(
        (item) => item.linha === patrimonio.linha
      );

      if (!decisao) {
        return `Defina um setor para o patrimônio da linha ${patrimonio.linha}.`;
      }

      if (
        decisao.acao === "ASSOCIAR" &&
        !decisao.setorId
      ) {
        return `Selecione um setor para o patrimônio da linha ${patrimonio.linha}.`;
      }

      if (
        decisao.acao === "CRIAR" &&
        !decisao.nomeNovoSetor?.trim()
      ) {
        return `Informe o nome do novo setor para o patrimônio da linha ${patrimonio.linha}.`;
      }
    }

    return null;
  }

function aplicarCodigosSugeridos() {
  if (!preview) return;

  const sugeridos = preview.patrimonios.filter(
    (patrimonio) =>
      patrimonio.codigoSugerido != null &&
      patrimonio.codigoSugerido > 0
  );

  if (sugeridos.length === 0) {
    setErro("Não existem códigos sugeridos para aplicar.");
    return;
  }

  setCorrecoesCodigos((atuais) => {
    const atualizados = { ...atuais };

    for (const patrimonio of sugeridos) {
      atualizados[patrimonio.linha] =
        patrimonio.codigoSugerido!.toString();
    }

    return atualizados;
  });

  setLinhasCodigosEditados((atuais) => {
    const novasLinhas = new Set(atuais);

    for (const patrimonio of sugeridos) {
      novasLinhas.add(patrimonio.linha);
    }

    return novasLinhas;
  });

  setCodigosSugeridosAplicados(
    new Set(sugeridos.map((patrimonio) => patrimonio.linha))
  );

  setPreparacao(null);
  setConfirmacao(null);
  setErro("");
}

  async function handlePrepare() {
    if (!arquivo || !preview) return;

    const erroValidacao = validarDecisoes();

    if (erroValidacao) {
      setErro(erroValidacao);
      return;
    }

    setLoading(true);
    setErro("");
    setPreparacao(null);
    setCodigosSugeridosAplicados(new Set());

    try {
      const correcoesCodigos = obterCorrecoesCodigos();

        if (correcoesCodigos === null) {
        return;
        }

        const decisoes: DecisoesImportacao = {
        decisoesSetores,
        decisoesSemSetor,
        correcoesCodigos,
        };

      const resultado =
  await patrimonioService.prepareImport(
    arquivo,
    decisoes
  );

setPreparacao(resultado);

    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível preparar a importação."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!arquivo || !preparacao?.prontoParaImportar) {
        setErro("A importação ainda não está pronta para confirmação.");
        return;
    }

    if (confirmacao?.sucesso) {
        return;
    }

    setLoading(true);
    setErro("");

    try {

        const correcoesCodigos: DecisaoCodigo[] =
        preparacao.patrimonios.map((patrimonio) => ({
          linha: patrimonio.linha,
          cd_patrimonial: patrimonio.cd_patrimonial ?? 0,
        }));

      const codigoInvalido = correcoesCodigos.find(
        (item) =>
          !Number.isInteger(item.cd_patrimonial) ||
          item.cd_patrimonial <= 0
      );

      if (codigoInvalido) {
        setErro(
          `O patrimônio da linha ${codigoInvalido.linha} não possui um código válido na preparação. Prepare a importação novamente.`
        );

        return;
      }

        const decisoes: DecisoesImportacao = {
        decisoesSetores,
        decisoesSemSetor,
        correcoesCodigos,
        };

        const resultado =
        await patrimonioService.confirmImport(
            arquivo,
            decisoes
        );

        if (!resultado.sucesso) {
        setErro(
            resultado.erros?.join("; ") ||
            resultado.message ||
            "Não foi possível concluir a importação."
        );
        return;
        }

        setConfirmacao(resultado);
    } catch (error) {
        setErro(
        error instanceof Error
            ? error.message
            : "Ocorreu um erro ao confirmar a importação."
        );
    } finally {
        setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-4 text-sm text-blue-600 hover:underline"
          >
            ← Voltar
          </button>

          <h1 className="text-2xl font-bold text-gray-900">
            Importação em lote
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Importe vários patrimônios utilizando uma planilha Excel.
          </p>
        </div>

        <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            1. Selecionar planilha
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Selecione um arquivo Excel no formato .xlsx.
            O tamanho máximo permitido é 5 MB.
          </p>

          <div className="mt-5">
            <input
              type="file"
              accept=".xlsx"
              onChange={(event) => {
                const selecionado =
                  event.target.files?.[0] ?? null;

                setArquivo(selecionado);
                setPreview(null);
                setPreparacao(null);
                setCorrecoesCodigos({});
                setLinhasCodigosEditados(new Set());
                setCodigosSugeridosAplicados(new Set());
                setConfirmacao(null);
                setDecisoesSetores([]);
                setDecisoesSemSetor([]);
                setErro("");
              }}
              className="block w-full text-sm text-gray-700
                file:mr-4 file:rounded-md file:border-0
                file:bg-blue-50 file:px-4 file:py-2
                file:text-sm file:font-medium file:text-blue-700
                hover:file:bg-blue-100"
            />
          </div>

          {arquivo && (
            <p className="mt-3 text-sm text-gray-600">
              Arquivo selecionado: <strong>{arquivo.name}</strong>
            </p>
          )}

          <button
            type="button"
            onClick={handlePreview}
            disabled={!arquivo || loading}
            className="mt-6 rounded-md bg-blue-600 px-5 py-2.5
              text-sm font-medium text-white hover:bg-blue-700
              disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Analisando..." : "Analisar planilha"}
          </button>
        </section>

        {erro && (
          <p className="mt-5 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {erro}
          </p>
        )}

        {preview && (
          <>
            <section className="mt-8 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900">
                2. Resultado da análise
              </h2>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ResumoCard
                  titulo="Total de linhas"
                  valor={preview.resumo.totalLinhas}
                />

                <ResumoCard
                  titulo="Patrimônios válidos"
                  valor={preview.resumo.totalValidas}
                />

                <ResumoCard
                  titulo="Linhas com erros"
                  valor={preview.resumo.totalComErros}
                />

                <ResumoCard
                  titulo="Setores desconhecidos"
                  valor={preview.resumo.totalSetoresDesconhecidos}
                />
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50 text-gray-600">
                      <th className="p-3">Linha</th>
                      <th className="p-3">Código</th>
                      <th className="p-3">Descrição</th>
                      <th className="p-3">Setor</th>
                      <th className="p-3">Situação</th>
                      <th className="p-3">Problemas</th>
                    </tr>
                  </thead>

                  <tbody>
                    {preview.patrimonios.map((patrimonio) => (
                      <tr
                        key={patrimonio.linha}
                        className="border-b last:border-0"
                      >
                        <td className="p-3">{patrimonio.linha}</td>
                        <td className="p-3">
                          {patrimonio.cd_patrimonial ?? "-"}
                        </td>
                        <td className="p-3">
                          {patrimonio.descricao || "-"}
                        </td>
                        <td className="p-3">
                          {patrimonio.setor || "-"}
                        </td>
                        <td className="p-3">
                          {patrimonio.situacao}
                        </td>
                        <td className="p-3">
                          {patrimonio.problemas.length > 0 ? (
                            <span className="text-red-600">
                              {patrimonio.problemas.join("; ")}
                            </span>
                          ) : (
                            <span className="text-green-600">
                              Sem problemas
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {preview.setoresDesconhecidos.length > 0 && (
              <section className="mt-8 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900">
                  3. Resolver setores desconhecidos
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Escolha como cada setor informado na planilha
                  deverá ser tratado.
                </p>

                <div className="mt-5 space-y-5">
                  {preview.setoresDesconhecidos.map((setor) => {
                    const decisao = decisoesSetores.find(
                      (item) =>
                        item.nomePlanilha === setor.nomePlanilha
                    );

                    return (
                      <div
                        key={setor.nomePlanilha}
                        className="rounded-lg border border-gray-200 p-4"
                      >
                        <div className="mb-3">
                          <p className="font-medium text-gray-900">
                            {setor.nomePlanilha}
                          </p>

                          <p className="text-sm text-gray-500">
                            Encontrado nas linhas:{" "}
                            {setor.linhas.join(", ")}
                          </p>
                        </div>

                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          O que deseja fazer?
                        </label>

                        <select
                          value={decisao?.acao ?? ""}
                          onChange={(event) => {
                            const acao = event.target.value as
                              | "CRIAR"
                              | "ASSOCIAR"
                              | "RENOMEAR";

                            if (acao === "CRIAR") {
                              atualizarDecisaoSetor(
                                setor.nomePlanilha,
                                {
                                  acao,
                                  nomeNovoSetor: setor.nomePlanilha,
                                  setorId: undefined,
                                  nomeCorrigido: undefined,
                                }
                              );
                            } else if (acao === "ASSOCIAR") {
                              atualizarDecisaoSetor(
                                setor.nomePlanilha,
                                {
                                  acao,
                                  setorId: undefined,
                                  nomeNovoSetor: undefined,
                                  nomeCorrigido: undefined,
                                }
                              );
                            } else {
                              atualizarDecisaoSetor(
                                setor.nomePlanilha,
                                {
                                  acao,
                                  nomeCorrigido: "",
                                  setorId: undefined,
                                  nomeNovoSetor: undefined,
                                }
                              );
                            }
                          }}
                          className="w-full rounded-md border border-gray-300 p-2 text-sm sm:max-w-md"
                        >
                          <option value="">
                            Selecione uma ação
                          </option>
                          <option value="CRIAR">
                            Criar um novo setor
                          </option>
                          <option value="ASSOCIAR">
                            Associar a um setor existente
                          </option>
                          <option value="RENOMEAR">
                            Corrigir o nome e associar
                          </option>
                        </select>

                        {decisao?.acao === "CRIAR" && (
                          <div className="mt-4">
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                              Nome do novo setor
                            </label>

                            <input
                              type="text"
                              value={decisao.nomeNovoSetor ?? ""}
                              onChange={(event) =>
                                atualizarDecisaoSetor(
                                  setor.nomePlanilha,
                                  {
                                    nomeNovoSetor: event.target.value,
                                  }
                                )
                              }
                              className="w-full rounded-md border border-gray-300 p-2 text-sm sm:max-w-md"
                            />
                          </div>
                        )}

                        {decisao?.acao === "ASSOCIAR" && (
                          <div className="mt-4">
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                              Setor existente
                            </label>

                            <select
                              value={decisao.setorId ?? ""}
                              onChange={(event) =>
                                atualizarDecisaoSetor(
                                  setor.nomePlanilha,
                                  {
                                    setorId: Number(event.target.value),
                                  }
                                )
                              }
                              className="w-full rounded-md border border-gray-300 p-2 text-sm sm:max-w-md"
                            >
                              <option value="">
                                Selecione um setor
                              </option>

                              {preview.setoresDisponiveis.map(
                                (opcao) => (
                                  <option
                                    key={opcao.id}
                                    value={opcao.id}
                                  >
                                    {opcao.nome}
                                  </option>
                                )
                              )}
                            </select>
                          </div>
                        )}

                        {decisao?.acao === "RENOMEAR" && (
                          <div className="mt-4">
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                              Nome correto do setor existente
                            </label>

                            <input
                              type="text"
                              value={decisao.nomeCorrigido ?? ""}
                              onChange={(event) =>
                                atualizarDecisaoSetor(
                                  setor.nomePlanilha,
                                  {
                                    nomeCorrigido: event.target.value,
                                  }
                                )
                              }
                              placeholder="Digite o nome do setor existente"
                              className="w-full rounded-md border border-gray-300 p-2 text-sm sm:max-w-md"
                            />
                            <p className="mt-1 text-xs text-gray-500">
                              Informe o nome de um setor já cadastrado.
                              Nenhum setor existente será renomeado.
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {preview.patrimoniosSemSetor.length > 0 && (
              <section className="mt-8 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900">
                  4. Resolver patrimônios sem setor
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Cada patrimônio sem setor precisa receber uma
                  decisão individual.
                </p>

                <div className="mt-5 space-y-5">
                  {preview.patrimoniosSemSetor.map((patrimonio) => {
                    const decisao = decisoesSemSetor.find(
                      (item) => item.linha === patrimonio.linha
                    );

                    return (
                      <div
                        key={patrimonio.linha}
                        className="rounded-lg border border-gray-200 p-4"
                      >
                       <div className="mb-4">
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                Patrimônio da linha {patrimonio.linha}
                            </p>

                            <h3 className="mt-1 text-base font-semibold text-gray-900">
                                {preview.patrimonios.find(
                                (item) => item.linha === patrimonio.linha
                                )?.descricao || "Sem descrição"}
                            </h3>

                            <p className="mt-1 text-sm text-gray-600">
                                Código patrimonial:{" "}
                                <span className="font-medium">
                                {correcoesCodigos[patrimonio.linha] ??
                                    patrimonio.cd_patrimonial ??
                                    "-"}
                                </span>
                            </p>
                            </div>

                        <label className="mb-2 mt-3 block text-sm font-medium text-gray-700">
                          O que deseja fazer?
                        </label>

                        <select
                          value={decisao?.acao ?? ""}
                          onChange={(event) => {
                            const acao = event.target.value as
                              | "CRIAR"
                              | "ASSOCIAR";

                            atualizarDecisaoSemSetor(
                              patrimonio.linha,
                              {
                                acao,
                                setorId: undefined,
                                nomeNovoSetor:
                                  acao === "CRIAR" ? "" : undefined,
                              }
                            );
                          }}
                          className="w-full rounded-md border border-gray-300 p-2 text-sm sm:max-w-md"
                        >
                          <option value="">
                            Selecione uma ação
                          </option>
                          <option value="CRIAR">
                            Criar um novo setor
                          </option>
                          <option value="ASSOCIAR">
                            Associar a um setor existente
                          </option>
                        </select>

                        {decisao?.acao === "CRIAR" && (
                          <div className="mt-4">
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                              Nome do novo setor
                            </label>

                            <input
                              type="text"
                              value={decisao.nomeNovoSetor ?? ""}
                              onChange={(event) =>
                                atualizarDecisaoSemSetor(
                                  patrimonio.linha,
                                  {
                                    nomeNovoSetor: event.target.value,
                                  }
                                )
                              }
                              placeholder="Digite o nome do setor"
                              className="w-full rounded-md border border-gray-300 p-2 text-sm sm:max-w-md"
                            />
                          </div>
                        )}

                        {decisao?.acao === "ASSOCIAR" && (
                          <div className="mt-4">
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                              Setor existente
                            </label>

                            <select
                              value={decisao.setorId ?? ""}
                              onChange={(event) =>
                                atualizarDecisaoSemSetor(
                                  patrimonio.linha,
                                  {
                                    setorId: Number(event.target.value),
                                  }
                                )
                              }
                              className="w-full rounded-md border border-gray-300 p-2 text-sm sm:max-w-md"
                            >
                              <option value="">
                                Selecione um setor
                              </option>

                              {preview.setoresDisponiveis.map(
                                (opcao) => (
                                  <option
                                    key={opcao.id}
                                    value={opcao.id}
                                  >
                                    {opcao.nome}
                                  </option>
                                )
                              )}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}


            
            <section className="mt-8 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-lg font-semibold text-gray-900">
                5. Revisar códigos patrimoniais
              </h2>

              <button
                type="button"
                onClick={aplicarCodigosSugeridos}
                disabled={
                  !preview ||
                  !preview.patrimonios.some(
                    (patrimonio) =>
                      patrimonio.codigoSugerido != null &&
                      patrimonio.codigoSugerido > 0
                  )
                }
                className="inline-flex items-center justify-center gap-2 rounded-md
                  border border-blue-200 bg-blue-50 px-4 py-2
                  text-sm font-medium text-blue-700
                  hover:bg-blue-100
                  disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RefreshCw size={16} />
                Aplicar códigos sugeridos
              </button>
            </div>

            <p className="mt-1 text-sm text-gray-500">
                Confira os códigos identificados na planilha. Você pode corrigir
                qualquer código antes de preparar a importação.
            </p>

            <div className="mt-5 max-h-96 overflow-auto rounded-lg border border-gray-200">
                <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 bg-gray-50">
                    <tr className="border-b text-gray-600">
                    <th className="p-3">Linha</th>
                    <th className="p-3">Descrição</th>
                    <th className="p-3">Código patrimonial</th>
                    <th className="p-3">Situação</th>
                    </tr>
                </thead>

                <tbody>
                    {preview.patrimonios.map((patrimonio) => (
                    <tr key={patrimonio.linha} className="border-b last:border-0">
                        <td className="p-3 whitespace-nowrap">
                        {patrimonio.linha}
                        </td>

                        <td className="p-3 min-w-48">
                        {patrimonio.descricao || "Sem descrição"}
                        </td>

                        <td className="p-3 min-w-40">
                        <input
                            type="number"
                            min="1"
                            step="1"
                            value={correcoesCodigos[patrimonio.linha] ?? ""}
                            onChange={(event) =>
                            atualizarCodigo(
                                patrimonio.linha,
                                event.target.value
                            )
                            }
                            className="w-full rounded-md border border-gray-300 p-2"
                        />
                        </td>

                        <td className="p-3 min-w-48">
                        {codigosSugeridosAplicados.has(patrimonio.linha) ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-green-700">
                              <RefreshCw size={14} />
                              Código substituído
                            </span>
                          ) : patrimonio.codigoExistente ? (
                            <span className="font-medium text-red-600">
                              Código já cadastrado
                            </span>
                          ) : patrimonio.problemas.some((problema) =>
                              problema.includes("Código")
                            ) ? (
                            <span className="text-amber-600">
                              Código precisa de atenção
                            </span>
                          ) : (
                            <span className="text-green-600">
                              Sem problemas identificados
                            </span>
                          )}
                        </td>
                    </tr>
                    ))}
                </tbody>
                </table>
            </div>

            <p className="mt-3 text-xs text-gray-500">
                As alterações ainda não são gravadas no banco de dados.
                Os códigos serão validados durante a preparação.
            </p>
            </section>



            <section className="mt-8 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900">
                5. Preparar importação
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Verifique se todas as decisões foram preenchidas.
                Esta operação ainda não grava os dados no banco.
              </p>

              <button
                type="button"
                onClick={handlePrepare}
                disabled={loading}
                className="mt-5 rounded-md bg-blue-600 px-5 py-2.5
                  text-sm font-medium text-white hover:bg-blue-700
                  disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Preparando..." : "Validar preparação"}
              </button>

              {preparacao && (
                <div className="mt-6 border-t border-gray-200 pt-5">
                  <h3 className="font-semibold text-gray-900">
                    Resultado da preparação
                  </h3>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <ResumoCard
                      titulo="Patrimônios"
                      valor={preparacao.resumo.totalPatrimonios}
                    />

                    <ResumoCard
                      titulo="Setores a criar"
                      valor={preparacao.resumo.totalSetoresParaCriar}
                    />

                    <ResumoCard
                      titulo="Total de erros"
                      valor={preparacao.resumo.totalErros}
                    />
                  </div>

                  {preparacao.erros.length > 0 && (
                    <div className="mt-5 rounded-md bg-red-50 p-4">
                      <h4 className="font-medium text-red-800">
                        Problemas encontrados
                      </h4>

                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-red-700">
                        {preparacao.erros.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {preparacao.setoresParaCriar.length > 0 && (
                    <div className="mt-5">
                      <h4 className="font-medium text-gray-800">
                        Setores que serão criados
                      </h4>

                      <ul className="mt-2 list-disc pl-5 text-sm text-gray-600">
                        {preparacao.setoresParaCriar.map((nome) => (
                          <li key={nome}>{nome}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {preparacao.prontoParaImportar && (
                    <p className="mt-5 rounded-md bg-green-50 p-4 text-sm text-green-700">
                      A preparação foi concluída. Todos os dados
                      passaram pelas validações necessárias.
                      Nenhum registro foi gravado ainda.
                    </p>
                  )}
                </div>
              )}
              {preparacao?.prontoParaImportar && !confirmacao?.sucesso && (
                <div className="mt-8 border-t border-gray-200 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900">
                    6. Revisão final
                    </h3>

                    <p className="mt-2 text-sm text-gray-600">
                    Confira os dados abaixo. Ao confirmar, os patrimônios
                    serão cadastrados e os setores necessários serão criados.
                    </p>

                    <div className="mt-5 rounded-lg border border-gray-200 p-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                        <p className="text-sm text-gray-500">
                            Patrimônios que serão importados
                        </p>
                        <p className="text-2xl font-bold text-gray-900">
                            {preparacao.resumo.totalPatrimonios}
                        </p>
                        </div>

                        <div>
                        <p className="text-sm text-gray-500">
                            Novos setores
                        </p>
                        <p className="text-2xl font-bold text-gray-900">
                            {preparacao.resumo.totalSetoresParaCriar}
                        </p>
                        </div>
                    </div>
                    </div>

                    <div className="mt-5 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                        <tr className="border-b bg-gray-50 text-gray-600">
                            <th className="p-3">Código</th>
                            <th className="p-3">Descrição</th>
                            <th className="p-3">Setor resolvido</th>
                            <th className="p-3">Situação</th>
                        </tr>
                        </thead>

                        <tbody>
                        {preparacao.patrimonios.map((patrimonio) => (
                            <tr
                            key={patrimonio.linha}
                            className="border-b last:border-0"
                            >
                            <td className="p-3">
                                {patrimonio.cd_patrimonial ?? "-"}
                            </td>

                            <td className="p-3">
                                {patrimonio.descricao || "-"}
                            </td>

                            <td className="p-3">
                                {patrimonio.setorResolvido?.nome ?? "Não resolvido"}
                            </td>

                            <td className="p-3">
                                {patrimonio.situacao}
                            </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                    </div>

                    <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-medium text-amber-800">
                        Atenção: esta ação é definitiva.
                    </p>

                    <p className="mt-1 text-sm text-amber-700">
                        A confirmação enviará os dados ao servidor para gravação
                        no banco de dados. Revise os códigos, descrições e setores
                        antes de continuar.
                    </p>
                    </div>

                    <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={loading || !preparacao.prontoParaImportar}
                    className="mt-5 rounded-md bg-green-600 px-5 py-2.5
                        text-sm font-medium text-white hover:bg-green-700
                        disabled:cursor-not-allowed disabled:opacity-50"
                    >
                    {loading ? "Importando..." : "Confirmar e importar patrimônios"}
                    </button>
                </div>
                )}

                {confirmacao?.sucesso && (
                <div className="mt-8 rounded-lg border border-green-200 bg-green-50 p-6">
                    <h3 className="text-lg font-semibold text-green-800">
                    Importação concluída!
                    </h3>

                    <p className="mt-2 text-sm text-green-700">
                    {confirmacao.message}
                    </p>

                    {confirmacao.resumo && (
                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                        <p className="text-sm text-green-700">
                            Patrimônios importados
                        </p>
                        <p className="text-2xl font-bold text-green-800">
                            {confirmacao.resumo.totalImportado}
                        </p>
                        </div>

                        <div>
                        <p className="text-sm text-green-700">
                            Setores criados
                        </p>
                        <p className="text-2xl font-bold text-green-800">
                            {confirmacao.resumo.totalSetoresCriados}
                        </p>
                        </div>
                    </div>
                    )}

                    <button
                    type="button"
                    onClick={() => router.push("/patrimonios")}
                    className="mt-6 rounded-md bg-green-700 px-5 py-2.5
                        text-sm font-medium text-white hover:bg-green-800"
                    >
                    Ir para patrimônios
                    </button>
                </div>
                )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

interface ResumoCardProps {
  titulo: string;
  valor: number;
}

function ResumoCard({ titulo, valor }: ResumoCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
      <p className="text-sm text-gray-500">{titulo}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900">
        {valor}
      </p>
    </div>
  );
}
