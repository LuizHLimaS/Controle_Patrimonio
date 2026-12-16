
import type { DashboardResponse } from "@/types/dashboard.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export class DashboardError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "DashboardError";
    this.status = status;
  }
}

export const dashboardService = {
  async getDashboard(): Promise<DashboardResponse> {
    if (!API_URL) {
      throw new Error("URL da API não configurada.");
    }

    const response = await fetch(`${API_URL}/api/admin/dashboard`, {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new DashboardError(
        data?.message || "Erro ao carregar os dados do dashboard.",
        response.status
      );
    }

    return data as DashboardResponse;
  },
};
