"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Logo, cx } from "@/components/ui";
import { signOut } from "@/app/entrar/actions";

const ROLE_LABEL: Record<string, string> = {
  direccion: "Dirección",
  finanzas: "Finanzas",
  especialista: "Especialista",
  soporte: "Soporte",
  admin_tecnico: "Administración técnica",
  asesor: "Asesor comercial",
  sourcing: "Búsqueda de proveedores",
  compras: "Compras",
  logistica: "Logística",
  almacen: "Almacén",
};
const roleText = (roles: string[]) => roles.map((r) => ROLE_LABEL[r] ?? r.replaceAll("_", " ")).join(", ");

/** Todo el negocio en un solo menú. Lo marcado como ejemplo usa el negocio de src/lib/negocio-ejemplo.ts. */
export const SPACES = [
  { label: "Hoy", items: [{ href: "/admin", label: "Centro de comando" }] },
  {
    label: "Operación",
    items: [
      { href: "/admin/operaciones", label: "Operaciones" },
      { href: "/admin/compras", label: "Compras" },
      { href: "/admin/calidad", label: "Calidad" },
      { href: "/admin/envios", label: "Envíos" },
      { href: "/admin/almacen", label: "Almacén" },
    ],
  },
  {
    label: "Comercial",
    items: [
      { href: "/admin/solicitudes", label: "Solicitudes" },
      { href: "/admin/clientes", label: "Clientes" },
      { href: "/admin/cotizaciones", label: "Cotizaciones" },
    ],
  },
  {
    label: "Dinero",
    items: [
      { href: "/admin/dinero", label: "Cobros y ganancia" },
      { href: "/admin/pagos", label: "Comprobantes" },
    ],
  },
  {
    label: "Red",
    items: [
      { href: "/admin/proveedores", label: "Proveedores" },
      { href: "/admin/especialistas", label: "Especialistas" },
    ],
  },
  {
    label: "Ajustes",
    items: [
      { href: "/admin/equipo", label: "Equipo y permisos" },
      { href: "/admin/bitacora", label: "Bitácora" },
    ],
  },
];

const TABS = [
  { href: "/admin", label: "Hoy", icon: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/admin/operaciones", label: "Operaciones", icon: "M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9" },
  { href: "/admin/dinero", label: "Dinero", icon: "M3 7h18v10H3zM3 11h18M7 15h3" },
  { href: "/admin/solicitudes", label: "Solicitudes", icon: "M4 5h16v11H8l-4 4zM8 9h8M8 12h5" },
  { href: "/admin/mas", label: "Más", icon: "M4 6h16M4 12h16M4 18h16" },
];
const enMas = [
  "/admin/mas",
  "/admin/compras",
  "/admin/calidad",
  "/admin/envios",
  "/admin/almacen",
  "/admin/clientes",
  "/admin/cotizaciones",
  "/admin/pagos",
  "/admin/proveedores",
  "/admin/especialistas",
  "/admin/equipo",
  "/admin/bitacora",
];

function TabIcon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="relative size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

export function AdminShell({ children, name, roles }: { children: ReactNode; name: string; roles: string[] }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const tabOn = (href: string) => (href === "/admin/mas" ? enMas.some((h) => path.startsWith(h)) : active(href));
  return (
    <div className="flex min-h-dvh flex-1 bg-[#F3F1E4]">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-[#E3DDC8] bg-white/70 px-3 py-5 text-ink backdrop-blur-xl lg:flex">
        <div className="flex items-center justify-between px-3">
          <Link href="/admin" aria-label="Centro de comando">
            <Logo />
          </Link>
          <span className="rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">Equipo</span>
        </div>
        <nav className="mt-5 -mx-1 grid min-h-0 flex-1 content-start gap-3.5 overflow-y-auto px-1 pb-3 [scrollbar-width:none]">
          {SPACES.map((s) => (
            <div key={s.label}>
              <p className="label px-3 text-ink-2/70">{s.label}</p>
              <div className="mt-1 grid gap-0.5">
                {s.items.map((it) => (
                  <Link
                    key={it.label}
                    href={it.href}
                    aria-current={active(it.href) ? "page" : undefined}
                    className={cx(
                      "group relative flex h-10 items-center gap-2.5 rounded-[14px] px-4 text-[14px] font-semibold transition-colors duration-300",
                      active(it.href) ? "text-ink" : "text-ink-2 hover:bg-mist/70 hover:text-ink",
                    )}
                  >
                    {active(it.href) && (
                      <motion.span
                        layoutId="admin-rail"
                        className="absolute inset-0 rounded-[14px] bg-mist"
                        transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                      />
                    )}
                    <span className={cx("relative size-1.5 rounded-full", active(it.href) ? "bg-action" : "bg-ink-2/30")} />
                    <span className="relative">{it.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-2 flex shrink-0 items-center gap-3 rounded-[18px] bg-mist px-3 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-action text-[14px] font-bold text-white">
            {name
              .replace(/^Demo · /, "")
              .slice(0, 1)
              .toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{name}</p>
            <p className="truncate text-[12px] text-ink-2">{roleText(roles)}</p>
          </div>
          <form action={signOut} className="ml-auto shrink-0">
            <button
              type="submit"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="grid size-9 place-items-center rounded-full text-ink-2 transition-colors hover:bg-white hover:text-ink"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
                <path d="M10 17l-5-5 5-5" />
                <path d="M5 12h11" />
              </svg>
            </button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#E3DDC8]/70 bg-[#F3F1E4]/85 text-ink backdrop-blur-xl lg:hidden">
          <div className="flex h-14 items-center justify-between gap-2 px-5 pr-2">
            <Link href="/admin" aria-label="Centro de comando" className="flex items-center gap-2">
              <Logo />
              <span className="rounded-full bg-mist px-2 py-0.5 text-[10.5px] font-semibold text-ink-2">Equipo</span>
            </Link>
            <div className="flex items-center gap-1">
              <span className="grid size-9 place-items-center rounded-full bg-action text-[13px] font-bold text-white" title={`${name} · ${roleText(roles)}`}>
                {name
                  .replace(/^Demo · /, "")
                  .slice(0, 1)
                  .toUpperCase()}
              </span>
              <form action={signOut}>
                <button
                  type="submit"
                  aria-label="Cerrar sesión"
                  className="grid size-10 place-items-center rounded-full text-ink-2 hover:bg-mist hover:text-ink"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
                    <path d="M10 17l-5-5 5-5" />
                    <path d="M5 12h11" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </header>
        <main className="flex-1 pb-32 lg:pb-16">{children}</main>
        <nav
          aria-label="Menú del equipo"
          className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 items-center rounded-[24px] border border-[#E3DDC8] bg-white/95 p-1.5 text-ink shadow-[0_16px_36px_-16px_rgba(3,13,28,0.35)] backdrop-blur-xl lg:hidden"
          style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}
        >
          {TABS.map((t) => {
            const on = tabOn(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={cx(
                  "relative flex min-w-0 flex-col items-center gap-1 rounded-[18px] py-2 text-[10.5px] font-semibold",
                  on ? "text-ink" : "text-ink-2",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="admin-tab"
                    className="absolute inset-0 rounded-[18px] bg-[#ECE8DA]"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
                  />
                )}
                <TabIcon d={t.icon} />
                <span className="relative max-w-full truncate px-0.5">{t.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
