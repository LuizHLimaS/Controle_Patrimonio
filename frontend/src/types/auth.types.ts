export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthenticatedUser {
  id: number;
  email: string;
  role: string;
}

export interface LoginResponse {
  message: string;
  user: AuthenticatedUser;
}

export interface SessionResponse {
  authenticated: true;
  userId: number;
  role: string;
}