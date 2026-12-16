export type UserRole = "ADMIN" | "SUPER_ADMIN";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthenticatedUser {
  id: number;
  email: string;
  role: UserRole;
}

export interface LoginResponse {
  message: string;
  user: AuthenticatedUser;
}

export interface SessionResponse {
  authenticated: true;
  user: AuthenticatedUser;
}