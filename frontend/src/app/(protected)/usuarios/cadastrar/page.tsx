
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";

import { usersService, UserError } from "@/services/users.service";
import type { UserRole } from "@/types/users.types";

export default function NovoUsuarioPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("ADMIN");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (username.trim().length < 2) {
      setError("O nome deve possuir pelo menos 2 caracteres.");
      return;
    }

    if (password.length < 12) {
      setError("A senha deve possuir pelo menos 12 caracteres.");
      return;
    }

    try {
      setLoading(true);

      await usersService.create({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      });

      setSuccess("Usuário cadastrado com sucesso!");

      router.push("/usuarios");
      router.refresh();
    } catch (err) {
      if (err instanceof UserError) {
        setError(err.message);
      } else {
        setError("Não foi possível cadastrar o usuário.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="space-y-6 max-w-3xl mx-auto">

      {/* Cabeçalho */}
      <div>
        <Link
          href="/usuarios"
          className="mb-4 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-800"
        >
          <ArrowLeft size={16} />
          Voltar para usuários
        </Link>

        <h1 className="text-2xl font-bold text-gray-800">
          Cadastrar usuário
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Preencha os dados para criar um novo acesso ao sistema.
        </p>
      </div>

      {/* Formulário */}
      <div className="max-w-3xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nome */}
          <div>
            <label
              htmlFor="username"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Nome do usuário
            </label>

            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Digite o nome do usuário"
              required
              minLength={2}
              maxLength={100}
              className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition ${role === 'ADMIN' ? 'focus:border-blue-600' : 'focus:border-purple-600'} focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100`}
            />
          </div>

          {/* E-mail */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              E-mail
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@empresa.com"
              required
              maxLength={255}
              className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition ${role === 'ADMIN' ? 'focus:border-blue-600' : 'focus:border-purple-600'} focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100`}
            />
          </div>

          {/* Senha */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Senha inicial
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo de 12 caracteres"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition ${role === 'ADMIN' ? 'focus:border-blue-600' : 'focus:border-purple-600'} focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100`}
              />

            <p className="mt-1.5 text-xs text-gray-500">
              A senha deverá possuir pelo menos 12 caracteres.
            </p>
          </div>

          {/* Perfil */}
          <div>
            <label
              htmlFor="role"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Perfil de acesso
            </label>

            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition ${role === 'ADMIN' ? 'focus:border-blue-600' : 'focus:border-purple-600'} focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100`}
            >
              <option value="ADMIN">Administrador</option>
              <option value="SUPER_ADMIN">Super Administrador</option>
            </select>

            <p className="mt-1.5 text-xs text-gray-500">
              Super Administradores possuem acesso à gestão de usuários.
            </p>
          </div>

          {/* Mensagens */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* Ações */}
          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
            <Link
              href="/usuarios"
              className="inline-flex items-center justify-center rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
              Cancelar
            </Link>

            <button
              type="submit"
              disabled={loading}
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-medium transition text-white disabled:cursor-not-allowed disabled:opacity-60 ${role === 'ADMIN' ? 'bg-blue-600 hover:bg-blue-700' :  'bg-purple-600 hover:bg-purple-700'}`}
              >
              <Save size={17} />
              {loading ? "Cadastrando..." : "Cadastrar usuário"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
