"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/patrimonios": "Patrimônios",
  "/setores": "Setores",
  "/usuarios": "Usuários",
};

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();

  const { user, logout } = useAuth();

  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const pageTitle = pageTitles[pathname] ?? "Controle Patrimonial";

  async function handleLogout() {
    setLoggingOut(true);
    setError("");

    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Não foi possível encerrar a sessão. Tente novamente.");
      setLoggingOut(false);
    }
  }

  return (
    <header className="flex min-h-20 items-center justify-between border-b border-slate-200 bg-white px-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">
          {pageTitle}
        </h2>
        <p className="text-xs text-slate-500">
          Controle Patrimonial
        </p>
      </div>

      <div className="flex items-center gap-5">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 transition-colors duration-500 ease-in-out ${user?.role === 'ADMIN' ? 'text-blue-600' : 'text-purple-600'}`}>
            <UserRound size={20} />
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-medium text-slate-800">
              {user?.email}
            </p>

            <p className="text-xs text-slate-500">
              {user?.role === "SUPER_ADMIN"
                ? "Super Administrador"
                : "Administrador"}
            </p>
          </div>
        </div>

        <div className="h-8 w-px bg-slate-200" />

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Encerrar sessão"
        >
          <LogOut size={18} />
          <span className="hidden sm:inline">
            {loggingOut ? "Saindo..." : "Sair"}
          </span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="fixed right-6 top-24 z-50 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm text-red-600 shadow-lg"
        >
          {error}
        </div>
      )}
    </header>
  );
}
