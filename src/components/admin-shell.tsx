"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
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
      <aside className="grain sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col overflow-y-auto bg-navy px-4 [scrollbar-width:none] py-6 text-white lg:flex">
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
                        "flex h-9 items-center rounded-lg px-3 text-[14px] transition",
                        active(it.href) ? "bg-white/12 font-medium text-white" : "text-white/70 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      {it.label}
                    </Link>
                  ) : (
                    <span key={it.label} className="flex h-9 items-center justify-between rounded-lg px-3 text-[14px] text-white/30">
                      {it.label}
                      <span className="text-[10px] tracking-wide">PRÓXIMO</span>
                    </span>
                  ),
                )}
              </div>
            </div>
          ))}
        </nav>
        <div className="relative z-10 mt-auto rounded-xl bg-white/5 px-3 py-3">
          <p className="truncate text-[13px] font-medium">{name}</p>
          <p className="truncate text-[12px] capitalize text-white/50">{roles.join(", ").replaceAll("_", " ")}</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-navy px-4 text-white lg:hidden">
          <Logo tone="white" />
          <nav className="flex gap-1 text-[13px]">
            <Link href="/admin" className={cx("rounded-full px-3 py-1.5", path === "/admin" ? "bg-white/15" : "text-white/70")}>Mando</Link>
            <Link href="/admin/solicitudes" className={cx("rounded-full px-3 py-1.5", path.startsWith("/admin/solicitudes") ? "bg-white/15" : "text-white/70")}>Solicitudes</Link>
          </nav>
        </header>
        <main className="flex-1 pb-16">{children}</main>
      </div>
    </div>
  );
}
