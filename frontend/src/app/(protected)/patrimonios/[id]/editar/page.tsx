
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { patrimonioService } from "@/services/patrimonio.service";
import { setorService } from "@/services/setor.service";

import type { Setor } from "@/types/setor.types";
import type { UpdatePatrimonioInput } from "@/types/patrimonio.types";

export default function EditarPatrimonioPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const id = Number(params.id);

  const [setores, setSetores] = useState<Setor[]>([]);
  const [situacoes, setSituacoes] = useState<string[]>([]);

  const [formulario, setFormulario] = useState({
    cd_patrimonial: "",
    descricao: "",
    setor_id: "",
    situacao: "",
    data_movimentacao: "",
    observacao: "",
  });

  const [carregandoDados, setCarregandoDados] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      if (!Number.isInteger(id) || id <= 0) {
        setErro("ID do patrimônio inválido.");
        setCarregandoDados(false);
        return;
      }

      try {
        const [resposta, listaSetores, listaSituacoes] =
          await Promise.all([
            patrimonioService.getById(id),
            setorService.getAll(),
            patrimonioService.getAllSituacoes(),
          ]);

        if (!ativo) return;

        const patrimonio = resposta.patrimonio;

        setSetores(listaSetores);
        setSituacoes(listaSituacoes);

        setFormulario({
          cd_patrimonial: String(patrimonio.cd_patrimonial),
          descricao: patrimonio.descricao ?? "",
          setor_id: String(patrimonio.setor_id),
          situacao: patrimonio.situacao ?? "",
          data_movimentacao: patrimonio.data_movimentacao
            ? patrimonio.data_movimentacao.slice(0, 10)
            : "",
          observacao: patrimonio.observacao ?? "",
        });
      } catch (error) {
        if (!ativo) return;

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar o patrimônio.",
        );
      } finally {
        if (ativo) {
          setCarregandoDados(false);
        }
      }
    }

    void carregarDados();

    return () => {
      ativo = false;
    };
  }, [id]);

  function handleChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) {
    const { name, value } = event.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErro("");
    setSalvando(true);

    try {
      const dados: UpdatePatrimonioInput = {
        cd_patrimonial: Number(formulario.cd_patrimonial),
        descricao: formulario.descricao.trim(),
        setor_id: Number(formulario.setor_id),
        situacao: formulario.situacao.trim(),
        data_movimentacao: formulario.data_movimentacao || null,
        observacao: formulario.observacao.trim() || null,
      };

      await patrimonioService.update(id, dados);

      router.push("/patrimonios");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o patrimônio.",
      );
    } finally {
      setSalvando(false);
    }
  }

  if (carregandoDados) {
    return (
      <div className="py-10 text-center text-sm text-gray-500">
        Carregando patrimônio...
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/patrimonios"
          className="inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-900"
        >
          <ArrowLeft size={16} />
          Voltar
        </Link>

        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          Editar patrimônio
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Atualize as informações do patrimônio.
        </p>
      </div>

      {erro && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {erro}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="cd_patrimonial"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Código patrimonial *
          </label>

          <input
            id="cd_patrimonial"
            name="cd_patrimonial"
            type="number"
            min="1"
            step="1"
            required
            value={formulario.cd_patrimonial}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label
            htmlFor="descricao"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Descrição *
          </label>

          <input
            id="descricao"
            name="descricao"
            type="text"
            required
            value={formulario.descricao}
            onChange={handleChange}
            placeholder="Descreva o patrimônio"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label
            htmlFor="setor_id"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Setor *
          </label>

          <select
            id="setor_id"
            name="setor_id"
            required
            value={formulario.setor_id}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Selecione um setor</option>

            {setores.map((setor) => (
              <option key={setor.id} value={setor.id}>
                {setor.nome}
              </option>
            ))}
          </select>

          {setores.length === 0 && (
            <p className="mt-1 text-xs text-red-600">
              Nenhum setor cadastrado.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="situacao"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Situação *
          </label>

          <input
            id="situacao"
            name="situacao"
            type="text"
            list="lista-situacoes"
            required
            value={formulario.situacao}
            onChange={handleChange}
            placeholder="Digite ou selecione uma situação"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <datalist id="lista-situacoes">
            {situacoes.map((situacao) => (
              <option key={situacao} value={situacao} />
            ))}
          </datalist>
        </div>

        <div>
          <label
            htmlFor="data_movimentacao"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Data de movimentação
          </label>

          <input
            id="data_movimentacao"
            name="data_movimentacao"
            type="date"
            value={formulario.data_movimentacao}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label
            htmlFor="observacao"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Observação
          </label>

          <textarea
            id="observacao"
            name="observacao"
            rows={4}
            value={formulario.observacao}
            onChange={handleChange}
            placeholder="Informações adicionais sobre o patrimônio..."
            className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 pt-5 sm:flex-row">
          <Link
            href="/patrimonios"
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-center text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            disabled={salvando || setores.length === 0}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {salvando ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </main>
  );
}
