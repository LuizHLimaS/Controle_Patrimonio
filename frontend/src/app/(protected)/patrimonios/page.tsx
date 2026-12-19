
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Pencil, QrCode, Trash2, Download, Plus } from "lucide-react";
import { patrimonioService } from "@/services/patrimonio.service";
import { setorService } from "@/services/setor.service";

import type {
  Patrimonio,
  PatrimonioPagination,
} from "@/types/patrimonio.types";

import type { Setor } from "@/types/setor.types";

export default function PatrimoniosPage() {
  const router = useRouter();
  const [patrimonios, setPatrimonios] = useState<Patrimonio[]>([]);
  const [setores, setSetores] = useState<Setor[]>([]);

  const [pagination, setPagination] =
    useState<PatrimonioPagination | null>(null);

  const [busca, setBusca] = useState("");
  const [setorSelecionado, setSetorSelecionado] = useState("");
  const [gerandoQrCodeId, setGerandoQrCodeId] = useState<number | null>(null);
  const [situacoes, setSituacoes] = useState<string[]>([]);
  const [situacaoSelecionada, setSituacaoSelecionada] = useState("");
  const [exportando, setExportando] = useState(false);

  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [deletandoId, setDeletandoId] = useState<number | null>(null);
  const [patrimonioParaInativar, setPatrimonioParaInativar] =
  useState<Patrimonio | null>(null);


  async function handleExportarExcel() {
    setExportando(true);

    try {
      const arquivo = await patrimonioService.exportarExcel();

      const url = window.URL.createObjectURL(arquivo);

      const link = document.createElement("a");
      link.href = url;

      const dataAtual = new Date().toISOString().slice(0, 10);

      link.download = `patrimonios_${dataAtual}.xlsx`;

      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Não foi possível exportar os patrimônios.",
      );
    } finally {
      setExportando(false);
    }
  }
  const carregarPatrimonios = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setErro("");

        const filtros: {
        page: number;
        limit: number;
        cd_patrimonial?: number;
        public_id?: string
        descricao?: string;
        setor_id?: number;
        situacao?: string;
        } = {
        page,
        limit: 10,
        };

        const termo = busca.trim();

        if (/^\d+$/.test(termo) && termo !== "") {
          filtros.cd_patrimonial = Number(termo);
        } else if (termo !== "") {
          filtros.descricao = termo;
        }

        if (setorSelecionado !== "") {
          filtros.setor_id = Number(setorSelecionado);
        }

        if (situacaoSelecionada !== "") {
          filtros.situacao = situacaoSelecionada;
        }

        const resultado = await patrimonioService.getAll(filtros);

        setPatrimonios(resultado.patrimonios);
        setPagination(resultado.pagination);
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os patrimônios.",
        );
      } finally {
        setLoading(false);
      }
    },
    [busca, setorSelecionado, situacaoSelecionada],
    
  );



  useEffect(() => {
    let ativo = true;

    async function carregarDadosIniciais() {
      try {
        setLoading(true);
        setErro("");

        const [listaSetores, listaSituacoes, resultado] = await Promise.all([
          setorService.getAll(),
          patrimonioService.getAllSituacoes(),
          patrimonioService.getAll({ page: 1, limit: 10 }),
        ]);

        if (!ativo) return;

        setSetores(listaSetores);
        setSituacoes(listaSituacoes);
        setPatrimonios(resultado.patrimonios);
        setPagination(resultado.pagination);
      } catch (error) {
        if (!ativo) return;

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados.",
        );
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    }

    void carregarDadosIniciais();

    return () => {
      ativo = false;
    };
  }, []);

  function handleBuscar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void carregarPatrimonios(1);
  }

    async function handleExcluir() {
      if (!patrimonioParaInativar) return;

      const id = patrimonioParaInativar.id;

      try {
        setDeletandoId(id);
        setErro("");

        await patrimonioService.delete(id);

        setPatrimonioParaInativar(null);

        await carregarPatrimonios(pagination?.page ?? 1);
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível inativar o patrimônio."
        );
      } finally {
        setDeletandoId(null);
      }
    }
    
  async function handleGerarQrCode(id: number, codigo: number) {
    try {
      setGerandoQrCodeId(id);
      setErro("");

      const imagem = await patrimonioService.gerarQrCode(id);

      const url = URL.createObjectURL(imagem);

      const link = document.createElement("a");
      link.href = url;
      link.download = `patrimonio-${codigo}-qrcode.png`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível gerar o QR Code.",
      );
    } finally {
      setGerandoQrCodeId(null);
    }
  }

  async function handleLimparFiltros() {
    setBusca("");
    setSetorSelecionado("");
    setSituacaoSelecionada("");

    try {
        setLoading(true);
        setErro("");

        const resultado = await patrimonioService.getAll({
        page: 1,
        limit: 10,
        });

        setPatrimonios(resultado.patrimonios);
        setPagination(resultado.pagination);
    } catch (error) {
        setErro(
        error instanceof Error
            ? error.message
            : "Não foi possível carregar os patrimônios."
        );
    } finally {
        setLoading(false);
    }
    }

  return (
    <main className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Patrimônios
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Consulte e gerencie os bens cadastrados.
          </p>
        </div>
        <div className="space-x-6 space-y-3">
        <button
            type="button"
            onClick={handleExportarExcel}
            disabled={exportando}
            className="inline-flex items-center gap-2 rounded-lg border border-green-600 px-4 py-2.5 text-sm font-medium text-green-700 transition hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />

            {exportando ? "Exportando..." : "Exportar Planilha XLSX"}
        </button>

        <button onClick={() => router.push("/patrimonios/cadastrar")} className="inline-flex items-center gap-2 rounded-lg border border-blue-600 px-4 py-2.5 text-sm font-medium text-blue-700 transition hover:bg-green-50">
          <Plus size={16} />
          Cadastrar Patrimônio
        </button>
      </div>
      </div>

      <form
        onSubmit={handleBuscar}
        className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label
              htmlFor="busca"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Código patrimonial ou descrição
            </label>

            <input
              id="busca"
              type="text"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Digite o código ou a descrição..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="setor"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Setor
            </label>

            <select
              id="setor"
              value={setorSelecionado}
              onChange={(event) =>
                setSetorSelecionado(event.target.value)
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Todos os setores</option>

              {setores.map((setor) => (
                <option key={setor.id} value={setor.id}>
                  {setor.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
                htmlFor="situacao"
                className="mb-2 block text-sm font-medium text-gray-700"
            >
                Situação
            </label>

            <select
                id="situacao"
                value={situacaoSelecionada}
                onChange={(event) =>
                setSituacaoSelecionada(event.target.value)
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
                <option value="">Todas as situações</option>

                {situacoes.map((situacao) => (
                <option key={situacao} value={situacao}>
                    {situacao}
                </option>
                ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={handleLimparFiltros}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Limpar filtros
          </button>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Pesquisar
          </button>
        </div>
      </form>

      {erro && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {erro}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-900">
            Lista de patrimônios
          </h2>

          {pagination && (
            <p className="mt-1 text-sm text-gray-500">
              {pagination.total} patrimônio(s) encontrado(s)
            </p>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3">Código</th>
                <th className="px-5 py-3">Descrição</th>
                <th className="px-5 py-3">Setor</th>
                <th className="px-5 py-3">Situação</th>
                <th className="px-5 py-3 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-gray-500"
                  >
                    Carregando patrimônios...
                  </td>
                </tr>
              ) : patrimonios.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-gray-500"
                  >
                    Nenhum patrimônio encontrado.
                  </td>
                </tr>
              ) : (
                patrimonios.map((patrimonio) => (
                  <tr
                    key={patrimonio.id}
                    className="hover:bg-gray-50"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-medium text-gray-900">
                      {patrimonio.cd_patrimonial}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {patrimonio.descricao}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {patrimonio.setor.nome}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                        {patrimonio.situacao}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          title="Gerar QR Code"
                          aria-label={`Gerar QR Code do patrimônio ${patrimonio.cd_patrimonial}`}
                          disabled={gerandoQrCodeId === patrimonio.id}
                          onClick={() =>
                            void handleGerarQrCode(
                              patrimonio.id,
                              patrimonio.cd_patrimonial,
                            )
                          }
                          className="inline-flex items-center justify-center rounded-lg bg-purple-50 p-2 text-purple-600 transition hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <QrCode size={17} />
                        </button>
                        <Link
                          href={`/patrimonios/${patrimonio.public_id}`}
                          title="Visualizar patrimônio"
                          className="inline-flex items-center justify-center rounded-lg bg-gray-100 p-2 text-gray-600 transition hover:bg-gray-200"
                        >
                          <Eye size={17} />
                        </Link>

                        <Link
                          href={`/patrimonios/${patrimonio.id}/editar`}
                          title="Editar patrimônio"
                          className="inline-flex items-center justify-center rounded-lg bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100"
                        >
                          <Pencil size={17} />
                        </Link>

                        <button
                          type="button"
                          title="Inativar patrimônio"
                          disabled={deletandoId === patrimonio.id}
                          onClick={() => setPatrimonioParaInativar(patrimonio)}
                          className="inline-flex items-center justify-center rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 0 && (
          <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Página {pagination.page} de {pagination.totalPages}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading || pagination.page <= 1}
                onClick={() =>
                  void carregarPatrimonios(pagination.page - 1)
                }
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>

              <button
                type="button"
                disabled={
                  loading ||
                  pagination.page >= pagination.totalPages
                }
                onClick={() =>
                  void carregarPatrimonios(pagination.page + 1)
                }
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>
      {patrimonioParaInativar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
                <Trash2 className="text-red-600" size={20} />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Inativar patrimônio
                </h2>

                <p className="mt-2 text-sm text-gray-600">
                  Tem certeza de que deseja inativar este patrimônio?
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-lg bg-gray-50 p-3">
              <p className="text-sm font-medium text-gray-900">
                Código: {patrimonioParaInativar.cd_patrimonial}
              </p>

              <p className="mt-1 text-sm text-gray-600">
                {patrimonioParaInativar.descricao}
              </p>
            </div>

            <p className="mt-4 text-sm text-gray-500">
              O registro não será apagado definitivamente, apenas ficará inativo.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deletandoId !== null}
                onClick={() => setPatrimonioParaInativar(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={deletandoId !== null}
                onClick={() => void handleExcluir()}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletandoId !== null ? "Inativando..." : "Confirmar inativação"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
