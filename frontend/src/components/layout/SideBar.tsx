
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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
    background: "#dcfce7",
    color: "#15803d",
  },
  {
    label: "Patrimônios",
    href: "/patrimonios",
    icon: Package,
    background: "#dbeafe",
    color: "#1d4ed8",
  },
  {
    label: "Setores",
    href: "/setores",
    icon: Building2,
    background: "#ffedd5",
    color: "#c2410c",
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  function isRouteActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function getItemStyle(
    href: string,
    background: string,
    color: string
  ): React.CSSProperties {
    const active = isRouteActive(href);
    const hovered = hoveredItem === href;

    return {
      backgroundColor: active || hovered ? background : "transparent",
      color: active || hovered ? color : "#475569",
      transition: "background-color 180ms ease, color 180ms ease",
    };
  }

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
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onMouseEnter={() => setHoveredItem(item.href)}
              onMouseLeave={() => setHoveredItem(null)}
              onFocus={() => setHoveredItem(item.href)}
              onBlur={() => setHoveredItem(null)}
              style={getItemStyle(
                item.href,
                item.background,
                item.color
              )}
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium"
            >
              <Icon size={20} strokeWidth={1.8} />
              {item.label}
            </Link>
          );
        })}

        {isSuperAdmin && (
          <Link
            href="/usuarios"
            onMouseEnter={() => setHoveredItem("/usuarios")}
            onMouseLeave={() => setHoveredItem(null)}
            onFocus={() => setHoveredItem("/usuarios")}
            onBlur={() => setHoveredItem(null)}
            style={getItemStyle(
              "/usuarios",
              "#f3e8ff",
              "#7e22ce"
            )}
            className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium"
          >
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
  );
}
