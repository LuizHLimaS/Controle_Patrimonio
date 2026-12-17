
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, UserPlus, Users, RefreshCw } from "lucide-react";

import { usersService, UserError } from "@/services/users.service";
import type { User } from "@/types/users.types";

export default function UsuariosPage() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const carregarUsuarios = useCallback(async () => {
    try {
        setLoading(true);
        setError("");

        const data = await usersService.getAll();
        setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
        if (err instanceof UserError) {
        setError(err.message);
        } else {
        setError("Não foi possível carregar os usuários.");
        }
    } finally {
        setLoading(false);
    }
    }, []);

    useEffect(() => {
    let ativo = true;

    usersService.getAll()
        .then((data) => {
        if (ativo) {
            setUsers(data);
        }
        })
        .catch((err) => {
        if (!ativo) return;

        if (err instanceof UserError) {
            setError(err.message);
        } else {
            setError("Não foi possível carregar os usuários.");
        }
        })
        .finally(() => {
        if (ativo) {
            setLoading(false);
        }
        });

    return () => {
        ativo = false;
    };
    }, []);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Usuários
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Gerencie os usuários e suas permissões de acesso.
          </p>
        </div>

        <Link
          href="/usuarios/novo"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <UserPlus size={18} />
          Cadastrar usuário
        </Link>
      </div>

      {/* Conteúdo */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Users size={20} className="text-gray-500" />

            <h2 className="font-semibold text-gray-800">
              Usuários cadastrados
            </h2>
          </div>

          <button
            type="button"
            onClick={carregarUsuarios}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Atualizar
          </button>
        </div>

        {error && (
          <div className="m-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Carregando usuários...
          </div>
        ) : users.length === 0 && !error ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Nenhum usuário cadastrado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Usuário</th>
                  <th className="px-5 py-4 font-semibold">Perfil</th>
                  <th className="px-5 py-4 font-semibold">Situação</th>
                  <th className="px-5 py-4 text-right font-semibold">
                    Ações
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <div className="font-medium text-gray-800">
                        {user.username}
                      </div>

                      <div className="mt-1 text-xs text-gray-500">
                        {user.email}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          user.role === "SUPER_ADMIN"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {user.role === "SUPER_ADMIN"
                          ? "Super Administrador"
                          : "Administrador"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          user.active
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {user.active ? "Ativo" : "Inativo"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end">
                        <Link
                          href={`/usuarios/${user.id}/editar`}
                          title="Editar usuário"
                          className="rounded-lg p-2 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={18} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && (
          <div className="border-t border-gray-200 px-5 py-3 text-xs text-gray-500">
            {users.length} {users.length === 1 ? "usuário cadastrado" : "usuários cadastrados"}
          </div>
        )}
      </div>
    </div>
  );
}
