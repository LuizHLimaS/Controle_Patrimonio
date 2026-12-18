
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";

import { setorService } from "@/services/setor.service";

export default function EditarSetorPage() {
  const router = useRouter();
  const params = useParams();

  const id = Number(params.id);

  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarSetor() {
      if (!Number.isInteger(id) || id <= 0) {
        setErro("Identificador do setor inválido.");
        setLoading(false);
        return;
      }

      try {
        const setor = await setorService.getById(id);

        setNome(setor.nome);
        setDescricao(setor.descricao ?? "");
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar o setor."
        );
      } finally {
        setLoading(false);
      }
    }

    void carregarSetor();
  }, [id]);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setErro("");

    const nomeNormalizado = nome.trim();

    if (nomeNormalizado.length < 2) {
      setErro("O nome deve possuir pelo menos 2 caracteres.");
      return;
    }

    if (nomeNormalizado.length > 100) {
      setErro("O nome deve possuir no máximo 100 caracteres.");
      return;
    }

    if (descricao.trim().length > 255) {
      setErro("A descrição deve possuir no máximo 255 caracteres.");
      return;
    }

    try {
      setSalvando(true);

      await setorService.update(id, {
        nome: nomeNormalizado,
        descricao: descricao.trim() || null,
      });

      router.push("/setores");
      router.refresh();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o setor."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl">
        <p className="text-sm text-gray-500">
          Carregando dados do setor...
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6">

      <div>
        <Link
          href="/setores"
          className="mb-4 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-800"
        >
          <ArrowLeft size={17} />
          Voltar para setores
        </Link>

        <h1 className="text-2xl font-bold text-gray-900">
          Editar setor
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Altere os dados do setor selecionado.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="nome"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Nome do setor <span className="text-red-500">*</span>
          </label>

          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Tecnologia da Informação"
            maxLength={100}
            required
            disabled={salvando}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-[#c2410c] focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
          />

          <p className="mt-1 text-xs text-gray-400">
            Informe um nome entre 2 e 100 caracteres.
          </p>
        </div>

        <div>
          <label
            htmlFor="descricao"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Descrição
          </label>

          <textarea
            id="descricao"
            value={descricao}
            onChange={(event) => setDescricao(event.target.value)}
            placeholder="Descreva a finalidade ou responsabilidade deste setor..."
            maxLength={255}
            rows={4}
            disabled={salvando}
            className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-[#c2410c] focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
          />

          <div className="mt-1 text-right text-xs text-gray-400">
            {descricao.length}/255 caracteres
          </div>
        </div>

        {erro && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {erro}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">

          <Link
            href="/setores"
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-center text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            disabled={salvando}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#c2410c] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#c2410c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={17} />

            {salvando ? "Salvando..." : "Salvar alterações"}
          </button>

        </div>
      </form>
    </main>
  );
}
