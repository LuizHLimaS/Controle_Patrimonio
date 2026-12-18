
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Save, UserRound } from "lucide-react";

import { usersService, UserError } from "@/services/users.service";
import { useAuth } from "@/contexts/AuthContext";

import type {
  User,
  UserRole,
  UserUpdateInput,
} from "@/types/users.types";

export default function EditarUsuarioPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user: currentUser } = useAuth();

  const id = Number(params.id);

  const [usuario, setUsuario] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("ADMIN");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const carregarUsuario = useCallback(async () => {
    if (!Number.isInteger(id) || id <= 0) {
      setError("ID do usuário inválido.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await usersService.getById(id);

      setUsuario(data);
      setUsername(data.username);
      setEmail(data.email);
      setRole(data.role);
    } catch (err) {
      setError(
        err instanceof UserError
          ? err.message
          : "Não foi possível carregar o usuário."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void carregarUsuario();
    }, 0);

    return () => clearTimeout(timer);
  }, [carregarUsuario]);

  const isOwnUser = currentUser?.id === id;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!usuario) return;

    setError("");
    setSuccess("");

    if (!username.trim() || !email.trim()) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }

    const data: UserUpdateInput = {
      username: username.trim(),
      email: email.trim(),
    };

    if (!isOwnUser) {
      data.role = role;
    }

    try {
      setSaving(true);

      await usersService.update(id, data);

      setSuccess("Usuário atualizado com sucesso.");

      setTimeout(() => {
        router.push("/usuarios");
        router.refresh();
      }, 1000);
    } catch (err) {
      setError(
        err instanceof UserError
          ? err.message
          : "Não foi possível atualizar o usuário."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-gray-500">
        Carregando usuário...
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || "Usuário não encontrado."}
        </div>

        <Link
          href="/usuarios"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-purple-600!"
        >
          <ArrowLeft size={16} />
          Voltar para usuários
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/usuarios"
          className="mb-4 inline-flex items-center gap-2 text-sm text-gray-500 transition"
        >
          <ArrowLeft size={16} />
          Voltar para usuários
        </Link>

        <h1 className="text-2xl font-bold text-gray-800">
          Editar usuário
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Altere as informações e permissões do usuário.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-200 px-6 py-5">
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 transition-colors duration-500 ease-in-out ${role === 'ADMIN' ? 'text-blue-600' : 'text-purple-600'}`}>
            <UserRound size={20} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-800">
              Dados do usuário
            </h2>
            <p className="text-xs text-gray-500">
              ID: {usuario.id}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="space-y-2">
            <label
              htmlFor="username"
              className="block text-sm font-medium text-gray-700"
            >
              Nome do usuário
            </label>

            <input
              id="username"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={100}
              required
              disabled={saving}
              className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition ${role === 'ADMIN' ? 'focus:border-blue-600' : 'focus:border-purple-600'} focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100`}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700"
            >
              E-mail
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              required
              disabled={saving}
              className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition ${role === 'ADMIN' ? 'focus:border-blue-600' : 'focus:border-purple-600'} focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100`}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="role"
              className="block text-sm font-medium text-gray-700"
            >
              Perfil de acesso
            </label>

            <select
              id="role"
              value={role}
              onChange={(event) =>
                setRole(event.target.value as UserRole)
              }
              disabled={saving || isOwnUser}
              className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition ${role === 'ADMIN' ? 'focus:border-blue-600' : 'focus:border-purple-600'} focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100`}
            >
              <option value="ADMIN">Administrador</option>
              <option value="SUPER_ADMIN">Super Administrador</option>
            </select>

            {isOwnUser && (
              <p className="text-xs text-gray-500">
                Você não pode alterar o próprio perfil de acesso.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <p className="text-sm font-medium text-gray-700">
              Situação da conta
            </p>

            <p className="mt-1 text-sm text-gray-500">
              {usuario.active ? "Usuário ativo" : "Usuário inativo"}
            </p>

            <p className="mt-2 text-xs text-gray-400">
              A alteração de situação é realizada pela listagem de usuários.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
            >
              {success}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:justify-end">
            <Link
              href="/usuarios"
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-center text-sm font-medium text-gray-600 transition hover:bg-gray-50"
            >
              Cancelar
            </Link>

            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-medium transition text-white disabled:cursor-not-allowed disabled:opacity-60 ${role === 'ADMIN' ? 'bg-blue-600 hover:bg-blue-700' :  'bg-purple-600 hover:bg-purple-700'}`}>
              <Save size={17} />
              {saving ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
