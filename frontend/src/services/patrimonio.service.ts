import type {
  CreatePatrimonioInput,
  PatrimonioFilters,
  PatrimoniosListResponse,
  PatrimonioResponse,
  PatrimonioPublico,
  PreviewImportacaoResponse,
  DecisoesImportacao,
  PrepareImportacaoResponse,
  ConfirmImportacaoResponse,
  UpdatePatrimonioInput,
} from "@/types/patrimonio.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export class PatrimonioError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "PatrimonioError";
    this.status = status;
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  statusAceitos: number[] = [],
): Promise<T> {
  if (!API_URL) {
    throw new Error("URL da API não configurada.");
  }

  const headers = new Headers(options.headers);

  const enviandoFormData = options.body instanceof FormData;

  if (!enviandoFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok && !statusAceitos.includes(response.status)) {
    throw new PatrimonioError(
      data?.message || "Erro ao comunicar com o servidor.",
      response.status,
    );
  }

  return data as T;
}

export const patrimonioService = {
  async getAll(
    filters: PatrimonioFilters = {},
  ): Promise<PatrimoniosListResponse> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, String(value));
      }
    });

    const queryString = params.toString();

    return request<PatrimoniosListResponse>(
      `/api/admin/patrimonios${queryString ? `?${queryString}` : ""}`,
    );
  },

  async getById(id: number): Promise<PatrimonioResponse> {
    return request<PatrimonioResponse>(`/api/admin/patrimonios/${id}`);
  },

  async getAllSituacoes(): Promise<string[]> {
  const response = await request<{
    message: string;
    situacoes: string[];
  }>("/api/admin/patrimonios/situacoes");

  return response.situacoes;
},

  async getPublicById(publicId: string): Promise<PatrimonioPublico> {
    return request<PatrimonioPublico>(
      `/api/public/patrimonios/${encodeURIComponent(publicId)}`,
    );
  },

  async gerarQrCode(id: number): Promise<Blob> {
    const response = await fetch(
      `${API_URL}/api/admin/patrimonios/${id}/qrcode`,
      {
        method: "GET",
        credentials: "include",
      },
    );

    if (!API_URL) {
      throw new Error("URL da API não configurada.");
    }

    if (!response.ok) {
      const erro = await response.json().catch(() => null);

      throw new PatrimonioError(
        erro?.message ?? "Erro ao gerar QR Code.",
        response.status,
      );
    }

    return response.blob();
  },

  async create(
    data: CreatePatrimonioInput,
  ): Promise<PatrimonioResponse> {
    return request<PatrimonioResponse>(
      "/api/admin/patrimonios",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
  },

  async delete(id: number): Promise<{ message: string }> {
  return request<{ message: string }>(
    `/api/admin/patrimonios/${id}`,
    {
      method: "DELETE",
    },
  );
},

  async previewImport(
    arquivo: File,
  ): Promise<PreviewImportacaoResponse> {
    const formData = new FormData();
    formData.append("arquivo", arquivo);

    return request<PreviewImportacaoResponse>(
      "/api/admin/patrimonios/import/preview",
      {
        method: "POST",
        body: formData,
      }
    );
  },

  async prepareImport(
    arquivo: File,
    decisoes: DecisoesImportacao,
  ): Promise<PrepareImportacaoResponse> {
    const formData = new FormData();
    
    formData.append("arquivo", arquivo);
    formData.append("decisoes", JSON.stringify(decisoes));

    return request<PrepareImportacaoResponse>(
      "/api/admin/patrimonios/import/prepare",
      {
        method: "POST",
        body: formData,
      },
      [422],
    );
  },

  async confirmImport(
    arquivo: File,
    decisoes: DecisoesImportacao,
  ): Promise<ConfirmImportacaoResponse> {
    const formData = new FormData();

    formData.append("arquivo", arquivo);
    formData.append("decisoes", JSON.stringify(decisoes));

    return request<ConfirmImportacaoResponse>(
      "/api/admin/patrimonios/import/confirm",
      {
        method: "POST",
        body: formData,
      },
      [422]
    )
  },

  async update(
    id: number,
    data: UpdatePatrimonioInput,
  ): Promise<PatrimonioResponse> {
    return request<PatrimonioResponse>(
      `/api/admin/patrimonios/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
    );
  },

  async exportarExcel(): Promise<Blob> {
    if (!API_URL) {
      throw new Error("URL da API não configurada.");
    }

    const response = await fetch(
      `${API_URL}/api/admin/patrimonios/export`,
      {
        method: "GET",
        credentials: "include",
      },
    );

    if (!response.ok) {
      let mensagem = "Não foi possível exportar os patrimônios.";

      try {
        const erro = await response.json();
        mensagem = erro.message || mensagem;
      } catch {
        // Mantém a mensagem padrão caso a API não retorne JSON.
      }

      throw new Error(mensagem);
    }

    return await response.blob();
  },

  async getProximoCodigo(): Promise<{ message: string; cd_patrimonial: number }> {
  return request<{ message: string; cd_patrimonial: number }>(
    "/api/admin/patrimonios/proximo-codigo"
  );
},
};