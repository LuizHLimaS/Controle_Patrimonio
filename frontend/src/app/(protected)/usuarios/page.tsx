
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Pencil,
  UserPlus,
  Users,
  RefreshCw,
  UserCheck,
  UserX,
} from "lucide-react";

import { usersService, UserError } from "@/services/users.service";
import { useAuth } from "@/contexts/AuthContext";
import type { User } from "@/types/users.types";

export default function UsuariosPage() {
  const { user: currentUser } = useAuth();
  const [usuarioSelecionado, setUsuarioSelecionado] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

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
    const timer = setTimeout(() => {
      void carregarUsuarios();
    }, 0);

    return () => clearTimeout(timer);
  }, [carregarUsuarios]);

async function alterarStatus(user: User) {
    const isOwnUser = currentUser?.id === user.id;

    if (user.active && isOwnUser) {
      setError("Você não pode inativar sua própria conta.");
      return;
    }

    const novoStatus = !user.active;

    try {
      setError("");
      setUpdatingUserId(user.id);

      const usuarioAtualizado = await usersService.updateStatus(user.id, {
        active: novoStatus,
      });

      setUsers((current) =>
        current.map((item) =>
          item.id === usuarioAtualizado.id ? usuarioAtualizado : item
        )
      );

      setUsuarioSelecionado(null);
    } catch (err) {
      if (err instanceof UserError) {
        setError(err.message);
      } else {
        setError("Não foi possível alterar a situação do usuário.");
      }
    } finally {
      setUpdatingUserId(null);
    }
  }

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

        <Link href="usuarios/cadastrar" className="inline-flex items-center gap-2 rounded-lg border border-[#7e22ce]!  px-4 py-2.5 text-sm font-medium text-[#7e22ce]! transition hover:bg-green-50">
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
            disabled={loading || updatingUserId !== null}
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
                {users.map((user) => {
                  const isOwnUser = currentUser?.id === user.id;
                  const updating = updatingUserId === user.id;

                  return (
                    <tr
                      key={user.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <div className="font-medium text-gray-800">
                          {user.username}
                          {isOwnUser && (
                            <span className="ml-2 text-xs text-gray-400">
                              (Você)
                            </span>
                          )}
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
                        <div className="flex justify-end gap-1">
                          <Link
                            href={`/usuarios/${user.id}/editar`}
                            title="Editar usuário"
                            className="rounded-lg p-2 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil size={18} />
                          </Link>

                          <button
                            type="button"
                            onClick={() => {
                              if (user.active) {
                                setUsuarioSelecionado(user);
                              } else {
                                void alterarStatus(user);
                              }
                            }}
                            disabled={
                              updatingUserId !== null ||
                              (isOwnUser && user.active)
                            }
                            title={
                              isOwnUser && user.active
                                ? "Você não pode inativar sua própria conta"
                                : user.active
                                  ? "Inativar usuário"
                                  : "Ativar usuário"
                            }
                            className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                              user.active
                                ? "text-gray-500 hover:bg-red-50 hover:text-red-600"
                                : "text-gray-500 hover:bg-green-50 hover:text-green-600"
                            }`}
                          >
                            {updating ? (
                              <RefreshCw
                                size={18}
                                className="animate-spin"
                              />
                            ) : user.active ? (
                              <UserX size={18} />
                            ) : (
                              <UserCheck size={18} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && (
          <div className="border-t border-gray-200 px-5 py-3 text-xs text-gray-500">
            {users.length}{" "}
            {users.length === 1
              ? "usuário cadastrado"
              : "usuários cadastrados"}
          </div>
        )}
      </div>
      {usuarioSelecionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                <UserX size={22} />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  Inativar usuário
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Tem certeza de que deseja inativar este usuário?
                </p>
              </div>
            </div>

            <div className="mb-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <p className="font-medium text-gray-800">
                {usuarioSelecionado.username}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                {usuarioSelecionado.email}
              </p>
            </div>

            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm text-red-700">
                Ao inativar este usuário, ele perderá o acesso ao sistema.
                Essa ação poderá ser revertida posteriormente.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setUsuarioSelecionado(null)}
                disabled={updatingUserId !== null}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void alterarStatus(usuarioSelecionado)}
                disabled={updatingUserId !== null}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {updatingUserId !== null ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Inativando...
                  </>
                ) : (
                  "Inativar usuário"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
