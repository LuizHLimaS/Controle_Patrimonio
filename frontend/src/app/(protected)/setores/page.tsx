
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2, X, AlertTriangle } from "lucide-react";

import { setorService } from "@/services/setor.service";
import type { Setor, PatrimonioDoSetor } from "@/types/setor.types";

export default function SetoresPage() {
  const [setores, setSetores] = useState<Setor[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [deletandoId, setDeletandoId] = useState<number | null>(null);
  const [setorSelecionado, setSetorSelecionado] = useState<Setor | null>(null);
  const [patrimoniosVinculados, setPatrimoniosVinculados] = useState<PatrimonioDoSetor[]>([]);
  const [carregandoVinculos, setCarregandoVinculos] = useState(false);
  const [erroModal, setErroModal] = useState("");
  const [modalAberto, setModalAberto] = useState(false);

  const carregarSetores = useCallback(async () => {
    try {
      setLoading(true);
      setErro("");

      const resultado = await setorService.getAll();
      setSetores(resultado);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os setores."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      try {
        setLoading(true);
        setErro("");

        const resultado = await setorService.getAll();

        if (ativo) {
          setSetores(resultado);
        }
      } catch (error) {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os setores."
          );
        }
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    }

    void carregarDados();

    return () => {
      ativo = false;
    };
  }, []);

  async function abrirModalExclusao(setor: Setor) {
    setSetorSelecionado(setor);
    setPatrimoniosVinculados([]);
    setErroModal("");
    setModalAberto(true);

    try {
        setCarregandoVinculos(true);

        const resultado = await setorService.getPatrimoniosBySetor(setor.id);

        setPatrimoniosVinculados(resultado);
    } catch (error) {
        setErroModal(
        error instanceof Error
            ? error.message
            : "Não foi possível consultar os patrimônios do setor."
        );
    } finally {
        setCarregandoVinculos(false);
    }
    }

    function fecharModal() {
    if (deletandoId !== null) return;

    setModalAberto(false);
    setSetorSelecionado(null);
    setPatrimoniosVinculados([]);
    setErroModal("");
    }

    async function confirmarExclusao() {
    if (!setorSelecionado || patrimoniosVinculados.length > 0) return;

    try {
        setDeletandoId(setorSelecionado.id);
        setErroModal("");

        await setorService.delete(setorSelecionado.id);

        fecharModal();
        await carregarSetores();
    } catch (error) {
        setErroModal(
        error instanceof Error
            ? error.message
            : "Não foi possível excluir o setor."
        );
    } finally {
        setDeletandoId(null);
    }
    }

  return (
    <main className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Setores
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Consulte e gerencie os setores cadastrados.
          </p>
        </div>

        <Link href="/setores/cadastrar" className="inline-flex items-center gap-2 rounded-lg border border-[#c2410c]! px-4 py-2.5 text-sm font-medium text-[#c2410c]! transition hover:bg-green-50">
          <Plus size={18} />
          Cadastrar setor
        </Link>
      </div>

      {erro && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {erro}
        </div>
      )}
    <div className="mx-auto p-5 max-w-[1500px] space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 w-max">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Total de setores
          </p>

          <p className="mt-2 text-3xl font-bold text-gray-900">
            {loading ? "—" : setores.length}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-900">
            Lista de setores
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            {setores.length} setor(es) cadastrado(s)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3">Nome</th>
                <th className="px-5 py-3">Descrição</th>
                <th className="px-5 py-3 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-5 py-10 text-center text-gray-500"
                    >
                    Carregando setores...
                  </td>
                </tr>
              ) : setores.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-5 py-10 text-center text-gray-500"
                    >
                    Nenhum setor cadastrado.
                  </td>
                </tr>
              ) : (
                setores.map((setor) => (
                  <tr key={setor.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {setor.nome}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {setor.descricao || "—"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/setores/${setor.id}/editar`}
                          title="Editar setor"
                          className="inline-flex items-center justify-center rounded-lg bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100"
                        >
                          <Pencil size={17} />
                        </Link>

                        <button
                          type="button"
                          title="Excluir setor"
                          aria-label={`Excluir setor ${setor.nome}`}
                          disabled={deletandoId === setor.id}
                          onClick={() =>
                            void abrirModalExclusao(setor)
                          }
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
      </div>
      </div>
      {modalAberto && setorSelecionado && (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
                fecharModal();
            }
            }}
        >
            <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal"
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
            >
            <div className="mb-5 flex items-start justify-between">
                <div className="flex items-center gap-3">
                <div className="rounded-full bg-red-100 p-3 text-red-600">
                    <AlertTriangle size={22} />
                </div>

                <div>
                    <h2
                    id="titulo-modal"
                    className="text-lg font-semibold text-gray-900"
                    >
                    Excluir setor
                    </h2>

                    <p className="text-sm text-gray-500">
                    {setorSelecionado.nome}
                    </p>
                </div>
                </div>

                <button
                type="button"
                onClick={fecharModal}
                disabled={deletandoId !== null}
                aria-label="Fechar modal"
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                >
                <X size={20} />
                </button>
            </div>

            {carregandoVinculos ? (
                <p className="py-6 text-center text-sm text-gray-500">
                Verificando patrimônios vinculados...
                </p>
            ) : erroModal ? (
                <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                {erroModal}
                </div>
            ) : patrimoniosVinculados.length > 0 ? (
                <>
                <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <p className="font-medium text-amber-800">
                    Não é possível excluir este setor.
                    </p>

                    <p className="mt-1 text-sm text-amber-700">
                    Existem {patrimoniosVinculados.length} patrimônio(s)
                    vinculado(s) a ele. Transfira-os para outro setor antes
                    de realizar a exclusão.
                    </p>
                </div>

                <div className="max-h-64 space-y-2 overflow-y-auto">
                    {patrimoniosVinculados.map((patrimonio) => (
                    <div
                        key={patrimonio.id}
                        className="rounded-lg border border-gray-200 p-3"
                    >
                        <p className="text-sm font-semibold text-gray-900">
                        Código: {patrimonio.cd_patrimonial}
                        </p>

                        <p className="mt-1 text-sm text-gray-600">
                        {patrimonio.descricao}
                        </p>
                    </div>
                    ))}
                </div>
                </>
            ) : (
                <p className="text-sm leading-relaxed text-gray-600">
                Este setor não possui patrimônios cadastrados.
                Deseja realmente excluir o setor{" "}
                <strong>{setorSelecionado.nome}</strong>?
                Esta ação não poderá ser desfeita.
                </p>
            )}

            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-5">
                <button
                type="button"
                onClick={fecharModal}
                disabled={deletandoId !== null}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                {patrimoniosVinculados.length > 0
                    ? "Fechar"
                    : "Cancelar"}
                </button>

                {!carregandoVinculos &&
                !erroModal &&
                patrimoniosVinculados.length === 0 && (
                    <button
                    type="button"
                    onClick={() => void confirmarExclusao()}
                    disabled={deletandoId !== null}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >
                    {deletandoId !== null
                        ? "Excluindo..."
                        : "Confirmar exclusão"}
                    </button>
                )}
            </div>
            </div>
        </div>
        )}
    </main>
  );
}
