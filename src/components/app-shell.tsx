"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Logo, cx } from "@/components/ui";

const NAV = [
  { href: "/app", label: "Inicio", icon: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/app/operaciones", label: "Rastrear", icon: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" },
  { href: "/app/traer", label: "Cotizar", icon: "M12 5v14M5 12h14", primary: true },
  { href: "/app/pagos", label: "Pagos", icon: "M3 7h18v10H3zM3 11h18" },
  { href: "/app/cuenta", label: "Cuenta", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0" },
];

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("size-[22px]", className)} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function isActive(path: string, href: string) {
  return href === "/app" ? path === "/app" : path.startsWith(href);
}

function initials(name: string) {
  return name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function AppShell({
  children,
  orgName,
  userName,
  isStaff,
  readOnly,
}: {
  children: ReactNode;
  orgName: string;
  userName: string;
  isStaff: boolean;
  readOnly: boolean;
}) {
  const path = usePathname();
  return (
    <div className="app-bg flex min-h-dvh flex-1 flex-col">
      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
        <div className="glass mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 rounded-full pl-5 pr-2 sm:h-16">
          <Link href="/app" aria-label="Inicio">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 rounded-full bg-mist/80 p-1 lg:flex">
            {NAV.filter((n) => !n.primary).map((n) => {
              const active = isActive(path, n.href);
              return (
                <Link key={n.href} href={n.href} className={cx("relative flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition", active ? "text-white" : "text-ink-2 hover:text-ink")}>
                  {active && <motion.span layoutId="pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", bounce: 0.15, duration: 0.5 }} />}
                  <Icon d={n.icon} className="relative size-[18px]" />
                  <span className="relative">{n.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            {isStaff && (
              <Link href="/admin" className="hidden h-10 items-center rounded-full px-4 text-[13px] font-medium text-ink-2 hover:bg-mist hover:text-ink md:inline-flex">
                Equipo
              </Link>
            )}
            <span className="hidden max-w-[200px] items-center gap-2 rounded-full bg-mist/80 py-1 pl-1 pr-3 md:flex" title={`${orgName}${readOnly ? " · solo lectura" : ""}`}>
              <span className="grid size-8 place-items-center rounded-full bg-ink text-[12px] font-semibold text-white">{initials(userName)}</span>
              <span className="truncate text-[13px] font-medium">{orgName}</span>
            </span>
            <Link
              href="/app/traer"
              className="hidden h-10 items-center gap-2 rounded-full bg-action px-5 text-[14px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(0,64,255,0.9)] transition hover:bg-action-ink active:scale-[0.97] sm:inline-flex sm:h-12"
            >
              <Icon d="M12 5v14M5 12h14" className="size-[18px]" />
              Cotizar
            </Link>
            <span className="grid size-10 place-items-center rounded-full bg-ink text-[12px] font-semibold text-white md:hidden">{initials(userName)}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-32 lg:pb-14">{children}</main>

      <nav
        className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 items-end rounded-[28px] bg-white/85 p-1.5 shadow-[0_0_0_1px_rgba(16,17,20,0.05),0_20px_40px_-18px_rgba(3,13,28,0.45)] backdrop-blur-2xl lg:hidden"
        style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}
      >
        {NAV.map((n) => {
          const active = isActive(path, n.href);
          return (
            <Link key={n.href} href={n.href} className="relative flex flex-col items-center gap-0.5 rounded-[22px] py-2 text-[11px] font-semibold">
              {n.primary ? (
                <span className="-mt-7 grid size-14 place-items-center rounded-full bg-action text-white shadow-[0_14px_28px_-8px_rgba(0,64,255,0.9)] ring-4 ring-white">
                  <Icon d={n.icon} />
                </span>
              ) : (
                <>
                  {active && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-[22px] bg-ink" transition={{ type: "spring", bounce: 0.15, duration: 0.45 }} />}
                  <Icon d={n.icon} className={cx("relative", active ? "text-white" : "text-ink-2")} />
                </>
              )}
              <span className={cx("relative", active && !n.primary ? "text-white" : n.primary ? "text-action" : "text-ink-2")}>{n.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
