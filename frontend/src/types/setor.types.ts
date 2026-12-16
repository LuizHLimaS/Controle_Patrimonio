
export interface Setor {
  id: number;
  nome: string;
}

export interface SetoresListResponse {
  message: string;
  setores: Setor[];
}
