"use client";

import { useEffect, useState } from "react";
import {
  dashboardService,
  DashboardError,
} from "@/services/dashboard.service";
import type {
  DashboardActivity,
  DashboardResponse,
} from "@/types/dashboard.types";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(date));
}

function getActivityDescription(activity: DashboardActivity) {
  return activity.observacao || activity.acao;
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    dashboardService
      .getDashboard()
      .then((data) => {
        if (active) {
          setDashboard(data);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;

        if (err instanceof DashboardError) {
          setError(err.message);
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Não foi possível carregar o dashboard.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-gray-500">Carregando dashboard...</p>
        </div>
      </main>
    );
  }

  if (error || !dashboard) {
    return (
      <main className="min-h-screen bg-gray-50 p-8">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl font-bold text-gray-900">
            Controle Patrimonial
          </h1>

          <p className="mt-4 text-red-600">
            {error || "Não foi possível carregar os dados."}
          </p>
        </div>
      </main>
    );
  }

  const indicadores = [
    {
      titulo: "Patrimônios",
      valor: dashboard.indicadores.totalPatrimonios,
    },
    {
      titulo: "Setores",
      valor: dashboard.indicadores.totalSetores,
    },
    {
      titulo: "Usuários ativos",
      valor: dashboard.indicadores.totalUsuarios,
    },
    {
      titulo: "Movimentações",
      valor: dashboard.indicadores.totalMovimentacoes,
      descricao: "Últimos 30 dias",
    },
  ];

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            Controle Patrimonial
          </h1>

          <p className="mt-2 text-gray-500">
            Bem-vindo ao painel administrativo.
          </p>
        </header>

        <section>
          <h2 className="mb-4 text-lg font-semibold text-gray-800">
            Visão geral
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {indicadores.map((indicador) => (
              <article
                key={indicador.titulo}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <p className="text-sm font-medium text-gray-500">
                  {indicador.titulo}
                </p>

                <p className="mt-3 text-3xl font-bold text-gray-900">
                  {indicador.valor}
                </p>

                {indicador.descricao && (
                  <p className="mt-2 text-xs text-gray-400">
                    {indicador.descricao}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-gray-800">
              Atividades recentes
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Movimentações registradas nos últimos 30 dias.
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            {dashboard.atividadesRecentes.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">
                Nenhuma atividade registrada nos últimos 30 dias.
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {dashboard.atividadesRecentes.map((atividade) => (
                  <article
                    key={atividade.id}
                    className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        {atividade.patrimonio.cd_patrimonial} —{" "}
                        {atividade.patrimonio.descricao || "Sem descrição"}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {getActivityDescription(atividade)}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        Responsável: {atividade.user.username}
                      </p>
                    </div>

                    <time className="shrink-0 text-sm text-gray-500">
                      {formatDate(atividade.data_acao)}
                    </time>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
