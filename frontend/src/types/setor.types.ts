export interface Setor {
  id: number;
  nome: string;
  descricao: string | null;
}

export interface SetoresListResponse {
  message: string;
  setores: Setor[];
}

export interface SetorResponse {
  message: string;
  setor: Setor;
}

export interface SetorInput {
  nome: string;
  descricao?: string | null;
}

export interface SetorDeleteResponse {
  message: string;
}
export interface PatrimonioDoSetor {
  id: number;
  cd_patrimonial: number;
  descricao: string;
}

export interface PatrimoniosDoSetorResponse {
  message: string;
  patrimonios: PatrimonioDoSetor[];
}