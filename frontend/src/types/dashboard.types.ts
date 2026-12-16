
export interface DashboardIndicators {
  totalPatrimonios: number;
  totalSetores: number;
  totalUsuarios: number;
  totalMovimentacoes: number;
}

export interface DashboardActivity {
  id: number;
  patrimonio_id: number;
  user_id: number;
  acao: string;
  data_acao: string;
  observacao: string | null;
  patrimonio: {
    cd_patrimonial: number;
    descricao: string | null;
  };
  user: {
    username: string;
  };
}

export interface DashboardResponse {
  message: string;
  indicadores: DashboardIndicators;
  atividadesRecentes: DashboardActivity[];
}
