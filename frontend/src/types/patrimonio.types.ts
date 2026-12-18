export interface SetorResumo {
  id: number;
  nome: string;
}

export interface Patrimonio {
  id: number;
  cd_patrimonial: number;
  public_id: string;
  descricao: string;
  setor_id: number;
  situacao: string;
  data_movimentacao: string | null;
  observacao: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  setor: SetorResumo;
}

export interface PatrimonioFilters {
  page?: number;
  limit?: number;
  cd_patrimonial?: number;
  descricao?: string;
  setor_id?: number;
  situacao?: string;
}

export interface PatrimonioPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PatrimoniosListResponse {
  message: string;
  patrimonios: Patrimonio[];
  pagination: PatrimonioPagination;
}

export interface PatrimonioResponse {
  message: string;
  patrimonio: Patrimonio;
}

export interface CreatePatrimonioInput {
  cd_patrimonial: number;
  descricao: string;
  setor_id: number;
  situacao: string;
  data_movimentacao?: string | null;
  observacao?: string | null;
}


export interface PatrimonioImportado {
  linha: number;
  cd_patrimonial: number | null;
  codigoExistente?: boolean;
  codigoSugerido?: number | null;
  descricao: string | null;
  setor: string;
  situacao: string;
  data_movimentacao: string | null;
  observacao: string | null;
  problemas: string[];
}

export interface DecisaoCodigo {
  linha: number;
  cd_patrimonial: number;
}

export interface DecisaoSetor {
  nomePlanilha: string;
  acao: "CRIAR" | "ASSOCIAR" | "RENOMEAR";
  setorId?: number;
  nomeCorrigido?: string;
  nomeNovoSetor?: string;
}

export interface DecisaoSemSetor {
  linha: number;
  acao: "CRIAR" | "ASSOCIAR";
  setorId?: number;
  nomeNovoSetor?: string;
}

export interface DecisoesImportacao {
  decisoesSetores: DecisaoSetor[];
  decisoesSemSetor: DecisaoSemSetor[];
  correcoesCodigos?: DecisaoCodigo[];
}

export interface PreviewImportacaoResumo {
  totalLinhas: number;
  totalValidas: number;
  totalComErros: number;
  totalSetores: number;
  totalSetoresEncontrados: number;
  totalSetoresDesconhecidos: number;
  totalPatrimoniosSemSetor: number;
}

export interface SetorEncontradoImportacao {
  nomePlanilha: string;
  linhas: number[];
  encontrado: boolean;
  setorExistente: SetorResumo | null;
}

export interface PatrimonioSemSetorImportacao {
  linha: number;
  cd_patrimonial: number | null;
}

export interface PreviewImportacaoResponse {
  message: string;
  arquivo: string;
  resumo: PreviewImportacaoResumo;
  setoresEncontrados: SetorEncontradoImportacao[];
  setoresDesconhecidos: SetorEncontradoImportacao[];
  patrimoniosSemSetor: PatrimonioSemSetorImportacao[];
  setoresDisponiveis: SetorResumo[];
  patrimonios: PatrimonioImportado[];
}

export type SetorResolvidoImportacao =
  | {
      tipo: "EXISTENTE";
      setorId: number;
      nome: string;
    }
  | {
      tipo: "CRIAR";
      nome: string;
    };

export interface PatrimonioPreparado extends PatrimonioImportado {
  codigoSugerido?: number | null;
  setorResolvido: SetorResolvidoImportacao | null;
}

export interface PrepareImportacaoResponse {
  message: string;
  arquivo: string;
  prontoParaImportar: boolean;
  erros: string[];
  resumo: {
    totalPatrimonios: number;
    totalSetoresParaCriar: number;
    totalErros: number;
  };
  setoresParaCriar: string[];
  patrimonios: PatrimonioPreparado[];
}

export interface ConfirmImportacaoResponse {
  sucesso: boolean;
  message: string;
  resumo?: {
    totalImportado: number;
    totalSetoresCriados: number;
  };
  erros?: string[];
}

export interface PatrimonioPublico {
  cd_patrimonial: number;
  public_id: string;
  descricao: string | null;
  situacao: string;
  data_movimentacao: string | null;
  observacao: string | null;
  created_at: string;
  updated_at: string;
  setor: {
    nome: string;
  };
}

export interface UpdatePatrimonioInput {
  cd_patrimonial: number;
  descricao: string;
  setor_id: number;
  situacao: string;
  data_movimentacao?: string | null;
  observacao?: string | null;
}