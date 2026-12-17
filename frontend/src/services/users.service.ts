
import type {
  User,
  UsersListResponse,
  UserResponse,
  UserInput,
  UserUpdateInput,
  UserStatusInput,
  //UserDeleteResponse,
} from "@/types/users.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export class UserError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "UserError";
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
    throw new UserError(
      data?.message || "Erro ao comunicar com o servidor.",
      response.status,
    );
  }

  return data as T;
}

export const usersService = {
  async getAll(): Promise<User[]> {
    const response = await request<UsersListResponse>(
      "/api/admin/usuarios",
    );

    return response.usuarios;
  },

  async getById(id: number): Promise<User> {
    const response = await request<UserResponse>(
      `/api/admin/usuarios/${id}`,
    );

    return response.usuario;
  },

  async create(data: UserInput): Promise<User> {
    const response = await request<UserResponse>(
      "/api/admin/usuarios",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );

    return response.usuario;
  },

  async update(
    id: number,
    data: UserUpdateInput,
  ): Promise<User> {
    const response = await request<UserResponse>(
      `/api/admin/usuarios/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
    );

    return response.usuario;
  },

  async updateStatus(
    id: number,
    data: UserStatusInput,
  ): Promise<User> {
    const response = await request<UserResponse>(
      `/api/admin/usuarios/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );

    return response.usuario;
  },
};
