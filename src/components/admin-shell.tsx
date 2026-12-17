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
    <div className="flex min-h-dvh flex-1 bg-canvas">
      <aside className="grain navy-lux sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col overflow-y-auto bg-navy px-4 [scrollbar-width:none] py-6 text-white lg:flex">
        <div className="relative z-10 flex items-center justify-between px-2">
          <Logo tone="white" />
          <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white/70">EQUIPO</span>
        </div>
        <nav className="relative z-10 mt-8 grid gap-5">
          {SPACES.map((s) => (
            <div key={s.label}>
              <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/40">{s.label}</p>
              <div className="mt-1.5 grid gap-0.5">
                {s.items.map((it) =>
                  "href" in it && it.href ? (
                    <Link
                      key={it.label}
                      href={it.href}
                      className={cx(
                        "group relative flex h-10 items-center gap-2.5 rounded-xl px-3 text-[14px] transition-colors duration-300",
                        active(it.href) ? "font-medium text-white" : "text-white/70 hover:text-white",
                      )}
                    >
                      {active(it.href) ? (
                        <motion.span
                          layoutId="admin-rail"
                          className="absolute inset-0 rounded-xl bg-white/[0.11] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                        >
                          <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-action shadow-[0_0_12px_rgba(0,64,255,0.9)]" />
                        </motion.span>
                      ) : (
                        <span className="absolute inset-0 rounded-xl bg-white/0 transition-colors duration-300 group-hover:bg-white/[0.05]" />
                      )}
                      <span className={cx("relative size-1.5 rounded-full transition", active(it.href) ? "bg-progress shadow-[0_0_8px_rgba(0,230,118,0.8)]" : "bg-white/30")} />
                      <span className="relative">{it.label}</span>
                    </Link>
                  ) : (
                    <span key={it.label} className="flex h-9 items-center justify-between rounded-lg px-3 text-[14px] text-white/30">
                      <span className="flex items-center gap-2.5"><Icon.Lock size={13} className="opacity-70" />{it.label}</span>
                      <span className="text-[9.5px] tracking-[0.14em]">PRÓXIMO</span>
                    </span>
                  ),
                )}
              </div>
            </div>
          ))}
        </nav>
        <div className="relative z-10 mt-auto flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.04] px-3 py-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-action to-[#3d6bff] text-[14px] font-semibold">{name.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0">
          <p className="truncate text-[13px] font-medium">{name}</p>
          <p className="truncate text-[12px] capitalize text-white/50">{roles.join(", ").replaceAll("_", " ")}</p>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="navy-lux sticky top-0 z-30 flex h-14 items-center justify-between px-4 text-white lg:hidden">
          <Logo tone="white" />
          <nav className="flex gap-1 text-[13px]">
            {[
              { href: "/admin", label: "Mando", on: path === "/admin" },
              { href: "/admin/solicitudes", label: "Solicitudes", on: path.startsWith("/admin/solicitudes") },
            ].map((l) => (
              <Link key={l.href} href={l.href} className={cx("relative rounded-full px-3 py-1.5 transition-colors", l.on ? "text-white" : "text-white/65")}>
                {l.on && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-full bg-white/15" transition={{ type: "spring", bounce: 0.15, duration: 0.45 }} />}
                <span className="relative">{l.label}</span>
              </Link>
            ))}
          </nav>
        </header>
        <main className="flex-1 pb-16">{children}</main>
      </div>
    </div>
  );
}
