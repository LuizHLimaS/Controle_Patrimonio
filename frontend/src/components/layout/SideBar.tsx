"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Building2,
  Users,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const navigationItems = [
    {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
    },
    {
        label: "Patrimônios",
        href: "/patrimonios",
        icon: Package,
    },
    {
        label: "Setores",
        href: "/setores",
        icon: Building2,
    },
    {
        label: "Usuários",
        href: "/usuarios",
        icon: Users,
    },
];

export default function Sidebar() {
    const pathname = usePathname();
    const { user } = useAuth();
    const isSuperAdmin = user?.role === "SUPER_ADMIN";

    return (
        <aside className="flex min-h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
            <div className="flex h-20 items-center border-b border-slate-200 px-6">
                <div>
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                    Controle Patrimonial
                </h1>
                <p className="text-xs text-slate-500">
                    Gestão de ativos
                </p>
                </div>
            </div>

            <nav className="flex-1 space-y-1 px-3 py-6">
                <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Menu principal
                </p>

                {navigationItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;

                return (
                    <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                        isActive
                        ? "bg-blue-50 text-blue-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                    >
                    <Icon size={20} strokeWidth={1.8} />
                    {item.label}
                    </Link>
                );
                })}

                {isSuperAdmin && (<Link href="/usuarios" className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${pathname === "/usuarios"? "bg-blue-50 text-blue-700"                                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
                        <Users size={20} strokeWidth={1.8} />
                        Usuários
                    </Link>
                )}
            </nav>

            <div className="border-t border-slate-200 p-4">
                <p className="text-xs text-slate-400">
                Controle Patrimonial
                </p>
                <p className="mt-1 text-xs text-slate-500">
                Sistema administrativo
                </p>
            </div>            
        </aside>

    )
}