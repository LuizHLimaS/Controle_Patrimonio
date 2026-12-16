
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ReactNode } from "react";
import { authService, AuthError } from "@/services/auth.service";
import type { AuthenticatedUser } from "@/types/auth.types";

interface AuthContextType {
  user: AuthenticatedUser | null;
  loading: boolean;
  error: string;
  checkSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const checkSession = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const session = await authService.getSession();
      setUser(session.user);
    } catch (err) {
      setUser(null);

      if (err instanceof AuthError && err.status === 401) {
        setError("");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível verificar sua sessão."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void checkSession();
    }, 0);

    return () => clearTimeout(timer);
  }, [checkSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      error,
      checkSession,
      logout,
    }),
    [user, loading, error, checkSession, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth deve ser utilizado dentro de um AuthProvider."
    );
  }

  return context;
}
