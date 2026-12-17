
"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";

type TokenStatus = "loading" | "valid" | "invalid" | "success";

function RedefinirSenhaContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<TokenStatus>("loading");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function verificarToken() {
      if (!token) {
        setStatus("invalid");
        return;
      }

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error("URL da API não configurada.");
        }

        const response = await fetch(
          `${apiUrl}/api/auth/verify-reset-token`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ token }),
          }
        );

        if (!ativo) return;

        setStatus(response.ok ? "valid" : "invalid");
      } catch {
        if (ativo) {
          setErro("Não foi possível verificar o token. Tente novamente.");
          setStatus("invalid");
        }
      }
    }

    verificarToken();

    return () => {
      ativo = false;
    };
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErro("");

    if (novaSenha.length < 12) {
      setErro("A senha deve possuir pelo menos 12 caracteres.");
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErro("As senhas informadas não coincidem.");
      return;
    }

    setCarregando(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;

      if (!apiUrl) {
        throw new Error("URL da API não configurada.");
      }

      const response = await fetch(
        `${apiUrl}/api/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            newPassword: novaSenha,
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Não foi possível redefinir a senha."
        );
      }

      setStatus("success");
      setNovaSenha("");
      setConfirmarSenha("");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Ocorreu um erro ao redefinir a senha."
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8">
      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          <LockKeyhole size={24} />
        </div>

        {status === "loading" && (
          <>
            <h1 className="text-2xl font-semibold text-gray-900">
              Verificando link
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Aguarde enquanto verificamos seu link de recuperação.
            </p>
          </>
        )}

        {status === "invalid" && (
          <>
            <h1 className="text-2xl font-semibold text-gray-900">
              Link inválido ou expirado
            </h1>

            <p className="mt-2 text-sm text-gray-600">
              Este link não é mais válido. Solicite uma nova recuperação de
              senha.
            </p>

            {erro && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {erro}
              </p>
            )}

            <Link
              href="/esqueci-senha"
              className="mt-6 block w-full rounded-lg bg-blue-600 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-blue-700"
            >
              Solicitar novo link
            </Link>
          </>
        )}

        {status === "valid" && (
          <>
            <h1 className="text-2xl font-semibold text-gray-900">
              Redefinir senha
            </h1>

            <p className="mt-2 text-sm text-gray-600">
              Escolha uma nova senha para acessar o sistema.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="novaSenha"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Nova senha
                </label>

                <input
                  id="novaSenha"
                  type="password"
                  value={novaSenha}
                  onChange={(event) => setNovaSenha(event.target.value)}
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmarSenha"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Confirmar nova senha
                </label>

                <input
                  id="confirmarSenha"
                  type="password"
                  value={confirmarSenha}
                  onChange={(event) => setConfirmarSenha(event.target.value)}
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {erro && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {erro}
                </div>
              )}

              <button
                type="submit"
                disabled={carregando}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {carregando ? "Salvando..." : "Redefinir senha"}
              </button>
            </form>
          </>
        )}

        {status === "success" && (
          <>
            <h1 className="text-2xl font-semibold text-gray-900">
              Senha redefinida!
            </h1>

            <p className="mt-2 text-sm text-gray-600">
              Sua senha foi alterada com sucesso. Agora você já pode acessar
              o sistema utilizando sua nova senha.
            </p>

            <Link
              href="/login"
              className="mt-6 block w-full rounded-lg bg-blue-600 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-blue-700"
            >
              Ir para o login
            </Link>
          </>
        )}

        {status !== "success" && (
          <Link
            href="/login"
            className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-gray-600 transition hover:text-blue-600"
          >
            <ArrowLeft size={16} />
            Voltar para o login
          </Link>
        )}
      </div>
    </main>
  );
}

export default function RedefinirSenhaPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gray-50">
          <p className="text-sm text-gray-600">Carregando...</p>
        </main>
      }
    >
      <RedefinirSenhaContent />
    </Suspense>
  );
}
