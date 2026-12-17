
export type UserRole = "ADMIN" | "SUPER_ADMIN";

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UsersListResponse {
  message: string;
  usuarios: User[];
}

export interface UserResponse {
  message: string;
  usuario: User;
}

export interface UserInput {
  username: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UserUpdateInput {
  username?: string;
  email?: string;
  role?: UserRole;
}

export interface UserStatusInput {
  active: boolean;
}

export interface UserDeleteResponse {
  message: string;
}
