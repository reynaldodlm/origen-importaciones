"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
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


const SPACES = [
  { label: "Mando", items: [{ href: "/admin", label: "Centro de comando", live: true }] },
  { label: "Comercial", items: [{ href: "/admin/solicitudes", label: "Solicitudes", live: true }, { href: "/admin/clientes", label: "Clientes", live: true }, { href: "/admin/cotizaciones", label: "Cotizaciones", live: true }] },
  { label: "Red", items: [{ label: "Proveedores" }, { label: "Especialistas" }] },
  { label: "Operación", items: [{ label: "Compras" }, { label: "Calidad" }, { label: "Envíos" }, { label: "Almacén" }] },
  { label: "Dinero", items: [{ href: "/admin/pagos", label: "Pagos", live: true }, { label: "Costos" }] },
  { label: "Ajustes", items: [{ label: "Equipo y permisos" }, { label: "Bitácora" }] },
];

export function AdminShell({ children, name, roles }: { children: ReactNode; name: string; roles: string[] }) {
  const path = usePathname();
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const on = navRef.current?.querySelector<HTMLElement>("[aria-current=page]");
    on?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path]);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <div className="flex min-h-dvh flex-1 bg-[#F3F1E4]">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-[#E3DDC8] bg-white/70 px-3 py-5 text-ink backdrop-blur-xl lg:flex">
        <div className="flex items-center justify-between px-3">
          <Link href="/admin" aria-label="Centro de comando"><Logo /></Link>
          <span className="rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">Equipo</span>
        </div>
        <nav className="mt-5 -mx-1 grid min-h-0 flex-1 content-start gap-3.5 overflow-y-auto px-1 pb-3 [scrollbar-width:none]">
          {SPACES.map((s) => (
            <div key={s.label}>
              <p className="label px-3 text-ink-2/70">{s.label}</p>
              <div className="mt-1 grid gap-0.5">
                {s.items.map((it) =>
                  "href" in it && it.href ? (
                    <Link
                      key={it.label}
                      href={it.href}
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
                  ) : (
                    <span key={it.label} className="flex h-8 items-center justify-between gap-2 rounded-full px-4 text-[13.5px] text-ink-2/45">
                      <span className="flex min-w-0 items-center gap-2.5"><Icon.Lock size={13} className="shrink-0" /><span className="truncate">{it.label}</span></span>
                      <span className="shrink-0 text-[10px] font-medium">Pronto</span>
                    </span>
                  ),
                )}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-2 flex shrink-0 items-center gap-3 rounded-[18px] bg-mist px-3 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-action text-[14px] font-bold text-white">{name.replace(/^Demo · /, "").slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{name}</p>
            <p className="truncate text-[12px] text-ink-2">{roleText(roles)}</p>
          </div>
          <form action={signOut} className="ml-auto shrink-0">
            <button type="submit" aria-label="Cerrar sesión" title="Cerrar sesión" className="grid size-9 place-items-center rounded-full text-ink-2 transition-colors hover:bg-white hover:text-ink">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5" /><path d="M5 12h11" /></svg>
            </button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#E3DDC8]/70 bg-[#F3F1E4]/85 text-ink backdrop-blur-xl lg:hidden">
          <div className="flex h-16 items-center gap-2 px-5 pr-3">
            <Link href="/admin" aria-label="Centro de comando"><Logo /></Link>
            <nav ref={navRef} className="no-scrollbar ml-auto flex min-w-0 gap-1 overflow-x-auto rounded-full bg-mist p-1 text-[13px] font-semibold">
              {[
                { href: "/admin", label: "Mando", on: path === "/admin" },
                { href: "/admin/solicitudes", label: "Solicitudes", on: path.startsWith("/admin/solicitudes") },
                { href: "/admin/clientes", label: "Clientes", on: path.startsWith("/admin/clientes") },
                { href: "/admin/cotizaciones", label: "Cotizaciones", on: path.startsWith("/admin/cotizaciones") },
                { href: "/admin/pagos", label: "Pagos", on: path.startsWith("/admin/pagos") },
              ].map((l) => (
                <Link key={l.href} href={l.href} aria-current={l.on ? "page" : undefined} className={cx("relative shrink-0 rounded-full px-3.5 py-2 transition-colors", l.on ? "text-ink" : "text-ink-2")}>
                  {l.on && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-full bg-white shadow-sm" transition={{ type: "spring", bounce: 0.15, duration: 0.45 }} />}
                  <span className="relative">{l.label}</span>
                </Link>
              ))}
            </nav>
            <form action={signOut}>
              <button type="submit" aria-label="Cerrar sesión" className="grid size-10 place-items-center rounded-full text-ink-2 hover:bg-mist hover:text-ink">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5" /><path d="M5 12h11" /></svg>
              </button>
            </form>
          </div>
        </header>
        <main className="flex-1 pb-16">{children}</main>
      </div>
    </div>
  );
}
