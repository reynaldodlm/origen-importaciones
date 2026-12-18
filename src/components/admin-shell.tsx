"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Logo, cx } from "@/components/ui";

const SPACES = [
  { label: "Mando", items: [{ href: "/admin", label: "Centro de comando", live: true }] },
  { label: "Comercial", items: [{ href: "/admin/solicitudes", label: "Solicitudes", live: true }, { label: "Clientes" }, { label: "Cotizaciones" }] },
  { label: "Red", items: [{ label: "Proveedores" }, { label: "Especialistas" }] },
  { label: "Operación", items: [{ label: "Compras" }, { label: "Calidad" }, { label: "Envíos" }, { label: "Almacén" }] },
  { label: "Dinero", items: [{ label: "Pagos" }, { label: "Costos" }] },
  { label: "Ajustes", items: [{ label: "Equipo y permisos" }, { label: "Bitácora" }] },
];

export function AdminShell({ children, name, roles }: { children: ReactNode; name: string; roles: string[] }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <div className="app-bg flex min-h-dvh flex-1 gap-4 lg:p-4">
      <aside className="glass sticky top-4 hidden h-[calc(100dvh-32px)] w-[248px] shrink-0 flex-col overflow-y-auto rounded-[28px] px-3 py-5 [scrollbar-width:none] lg:flex">
        <div className="flex items-center justify-between px-3">
          <Link href="/admin" aria-label="Centro de comando"><Logo /></Link>
          <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold tracking-wider text-white">EQUIPO</span>
        </div>
        <nav className="mt-7 grid gap-5">
          {SPACES.map((s) => (
            <div key={s.label}>
              <p className="label px-3 text-ink-2/70">{s.label}</p>
              <div className="mt-1.5 grid gap-0.5">
                {s.items.map((it) =>
                  "href" in it && it.href ? (
                    <Link
                      key={it.label}
                      href={it.href}
                      className={cx(
                        "group relative flex h-11 items-center gap-2.5 rounded-full px-4 text-[14px] font-medium transition-colors duration-300",
                        active(it.href) ? "text-white" : "text-ink-2 hover:bg-white hover:text-ink",
                      )}
                    >
                      {active(it.href) && (
                        <motion.span
                          layoutId="admin-rail"
                          className="absolute inset-0 rounded-full bg-ink shadow-[0_10px_22px_-12px_rgba(16,17,20,0.7)]"
                          transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                        />
                      )}
                      <span className={cx("relative size-1.5 rounded-full", active(it.href) ? "bg-progress" : "bg-ink-2/40")} />
                      <span className="relative">{it.label}</span>
                    </Link>
                  ) : (
                    <span key={it.label} className="flex h-9 items-center justify-between rounded-full px-4 text-[13.5px] text-ink-2/45">
                      <span className="flex items-center gap-2.5"><Icon.Lock size={13} />{it.label}</span>
                      <span className="text-[9.5px] font-semibold tracking-[0.14em]">PRÓXIMO</span>
                    </span>
                  ),
                )}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-[22px] bg-white px-3 py-3 shadow-[0_10px_24px_-18px_rgba(3,13,28,0.5)]">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-[14px] font-semibold text-white">{name.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{name}</p>
            <p className="truncate text-[12px] capitalize text-ink-2">{roles.join(", ").replaceAll("_", " ")}</p>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 px-3 pt-3 lg:hidden">
          <div className="glass flex h-14 items-center justify-between rounded-full pl-5 pr-1.5">
            <Link href="/admin" aria-label="Centro de comando"><Logo /></Link>
            <nav className="flex gap-1 rounded-full bg-mist/80 p-1 text-[13px] font-medium">
              {[
                { href: "/admin", label: "Mando", on: path === "/admin" },
                { href: "/admin/solicitudes", label: "Solicitudes", on: path.startsWith("/admin/solicitudes") },
              ].map((l) => (
                <Link key={l.href} href={l.href} className={cx("relative rounded-full px-3.5 py-2 transition-colors", l.on ? "text-white" : "text-ink-2")}>
                  {l.on && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", bounce: 0.15, duration: 0.45 }} />}
                  <span className="relative">{l.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="flex-1 pb-16">{children}</main>
      </div>
    </div>
  );
}
