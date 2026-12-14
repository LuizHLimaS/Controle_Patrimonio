
"use client";

import { useRouter } from "next/navigation";
import { authService, AuthError } from "@/services/auth.service";
import { useCallback, useEffect, useState } from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({
  children,
}: ProtectedRouteProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState("");

  const checkSession = useCallback(async () => {
  setLoading(true);
  setError("");

  try {
    await authService.getSession();
    setAuthenticated(true);
  } catch (err) {
    if (err instanceof AuthError && err.status === 401) {
      router.replace("/login");
      return;
    }

    setError(
      err instanceof Error
        ? err.message
        : "Não foi possível verificar sua sessão."
    );
  } finally {
    setLoading(false);
  }
}, [router]);

useEffect(() => {
  const timer = setTimeout(() => {
    void checkSession();
  }, 0);

  return () => clearTimeout(timer);
}, [checkSession]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-500">
          Verificando autenticação...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 px-4">
        <p className="text-sm text-red-600">
          {error}
        </p>

        <button
          onClick={checkSession}
          className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          Tentar novamente
        </button>
      </main>
    );
  }

  if (!authenticated) {
    return null;
  }

  return <>{children}</>;
}
