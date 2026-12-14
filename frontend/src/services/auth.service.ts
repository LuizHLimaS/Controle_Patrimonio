
import type {
  LoginCredentials,
  LoginResponse,
  SessionResponse,
} from "@/types/auth.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;


export class AuthError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}


async function request<T>(
  endpoint: string,
  options: RequestInit = {}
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
  throw new AuthError(
    data?.message || "Erro ao comunicar com o servidor.",
    response.status
  );
}

  return data as T;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    return request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  },

  async getSession(): Promise<SessionResponse> {
    return request<SessionResponse>("/api/auth/me", {
      method: "GET",
    });
  },

  async logout(): Promise<void> {
    await request<void>("/api/auth/logout", {
      method: "POST",
    });
  },
};
