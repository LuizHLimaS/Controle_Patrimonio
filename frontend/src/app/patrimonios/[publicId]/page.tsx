
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import {
  patrimonioService,
  PatrimonioError,
} from "@/services/patrimonio.service";

import type { PatrimonioPublico } from "@/types/patrimonio.types";

type EstadoConsulta = "carregando" | "sucesso" | "erro";

function formatarData(data: string | null): string {
  if (!data) return "Não informada";

  const dataFormatada = new Date(data);

  if (Number.isNaN(dataFormatada.getTime())) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(dataFormatada);
}

function CampoInformacao({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        {titulo}
      </p>

      <div className="mt-2 text-sm font-medium text-slate-700">
        {children}
      </div>
    </div>
  );
}

export default function PatrimonioPublicoPage() {
  const params = useParams<{ publicId: string }>();
  const publicId = params.publicId;

  const [patrimonio, setPatrimonio] =
    useState<PatrimonioPublico | null>(null);

  const [estado, setEstado] =
    useState<EstadoConsulta>("carregando");

  const [mensagemErro, setMensagemErro] = useState("");

  useEffect(() => {
    let cancelado = false;

    async function carregarPatrimonio() {
      try {
        const dados = await patrimonioService.getPublicById(publicId);

        if (cancelado) return;

        setPatrimonio(dados);
        setEstado("sucesso");
      } catch (error) {
        if (cancelado) return;

        if (error instanceof PatrimonioError && error.status === 404) {
          setMensagemErro("O patrimônio solicitado não foi encontrado.");
        } else {
          setMensagemErro(
            "Não foi possível consultar os dados. Tente novamente mais tarde.",
          );
        }

        setEstado("erro");
      }
    }

    void carregarPatrimonio();

    return () => {
      cancelado = true;
    };
  }, [publicId]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-200/70 px-4 py-10">
      <div className="w-full max-w-3xl">
        <header className="mb-8 text-center">
          
          <h1 className="text-2xl font-bold text-slate-800">
            Controle Patrimonial
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Consulta pública de patrimônio
          </p>
        </header>

        {estado === "carregando" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm ">
            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

            <p className="font-medium text-slate-700">
              Consultando patrimônio...
            </p>
          </section>
        )}

        {estado === "erro" && (
          <section className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <div className="mb-4 text-4xl font-bold text-red-500">!</div>

            <h2 className="text-lg font-semibold text-slate-800">
              Não foi possível realizar a consulta
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {mensagemErro}
            </p>
          </section>
        )}

        {estado === "sucesso" && patrimonio && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md text-center">
            <div className="bg-blue-700 px-6 py-8 text-white sm:px-8">
              <p className="text-sm font-medium text-blue-100">
                Patrimônio identificado
              </p>

              <h2 className="mt-2 text-3xl font-bold">
                Nº {patrimonio.cd_patrimonial}
              </h2>

              <p className="mt-2 text-sm text-blue-100">
                Informações cadastrais do bem patrimonial
              </p>
            </div>

            <div className="space-y-7 p-6 sm:p-8">
              <div className="grid gap-7 sm:grid-cols-2">
                <CampoInformacao titulo="Descrição">
                  {patrimonio.descricao || "Não informada"}
                </CampoInformacao>

                <CampoInformacao titulo="Setor responsável">
                  {patrimonio.setor.nome}
                </CampoInformacao>
              </div>

              <div className="border-t border-slate-100 pt-6">
                <div className="grid gap-7 sm:grid-cols-2">
                <CampoInformacao titulo="Situação atual">
                  <span className="inline-flex rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                    {patrimonio.situacao}
                  </span>
                </CampoInformacao>
                <CampoInformacao titulo="Observações">
                  <span className="whitespace-pre-wrap">
                    {patrimonio.observacao || "Nenhuma observação registrada"}
                  </span>
                </CampoInformacao>
                </div>
              </div>
            </div>

            <footer className="border-t border-slate-200 bg-slate-50 px-6 py-5 text-center">
              <p className="text-xs text-slate-500">
                Informação disponibilizada para consulta pública.
              </p>
            </footer>
          </section>
        )}

        <p className="mt-6 text-center text-xs text-slate-500">
          Sistema de Controle Patrimonial
        </p>
      </div>
    </main>
  );
}
