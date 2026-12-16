
import type { Request, Response } from "express";
import { getDashboardData } from "../../../backend/src/services/dashboard.service.js";

export async function index(req: Request, res: Response) {
  try {
    const dashboard = await getDashboardData();

    return res.status(200).json({
      message: "Dados do dashboard carregados com sucesso.",
      ...dashboard
    });

  } catch (error) {
    console.error("Erro ao carregar dashboard:", error);

    return res.status(500).json({
      message: "Erro interno ao carregar os dados do dashboard."
    });
  }
}
