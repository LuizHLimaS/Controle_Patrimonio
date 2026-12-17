import type {
  Setor,
  SetoresListResponse,
  SetorResponse,
  SetorInput,
  SetorDeleteResponse,
  PatrimonioDoSetor,
  PatrimoniosDoSetorResponse,
} from "@/types/setor.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export class SetorError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "SetorError";
    this.status = status;
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  if (!API_URL) {
    throw new Error("URL da API não configurada.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new SetorError(
      data?.message || "Erro ao comunicar com o servidor.",
      response.status,
    );
  }

  return data as T;
}

export const setorService = {

  async getAll(): Promise<Setor[]> {
    const response = await request<SetoresListResponse>(
      "/api/admin/setores",
    );

    return response.setores;
  },

  async getById(id: number): Promise<Setor> {
    const response = await request<SetorResponse>(
      `/api/admin/setores/${id}`,
    );

    return response.setor;
  },


  async create(data: SetorInput): Promise<Setor> {
    const response = await request<SetorResponse>(
      "/api/admin/setores",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );

    return response.setor;
  },


  async update(
    id: number,
    data: SetorInput,
  ): Promise<Setor> {
    const response = await request<SetorResponse>(
      `/api/admin/setores/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
    );

    return response.setor;
  },


  async delete(id: number): Promise<SetorDeleteResponse> {
    return request<SetorDeleteResponse>(
      `/api/admin/setores/${id}`,
      {
        method: "DELETE",
      },
    );
  },

  async getPatrimoniosBySetor(id: number): Promise<PatrimonioDoSetor[]> {
  const response = await request<PatrimoniosDoSetorResponse>(
    `/api/admin/setores/${id}/patrimonios`,
  );

  return response.patrimonios;
},
};