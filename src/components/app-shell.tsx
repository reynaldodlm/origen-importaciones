"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Logo, cx } from "@/components/ui";

const NAV = [
  { href: "/app", label: "Inicio", icon: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/app/operaciones", label: "Operaciones", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/app/traer", label: "Traer algo", icon: "M12 5v14M5 12h14", primary: true },
  { href: "/app/pagos", label: "Pagos", icon: "M3 7h18v10H3zM3 11h18" },
  { href: "/app/cuenta", label: "Cuenta", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0" },
];

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("size-[22px]", className)} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function isActive(path: string, href: string) {
  return href === "/app" ? path === "/app" : path.startsWith(href);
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
    <div className="flex min-h-dvh flex-1">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
        <Link href="/app" className="px-2">
          <Logo />
        </Link>
        <div className="mt-8 rounded-2xl bg-canvas px-3 py-3">
          <p className="truncate text-[13px] font-medium">{orgName}</p>
          <p className="truncate text-[12px] text-ink-2">
            {userName}
            {readOnly ? " · solo lectura" : ""}
          </p>
        </div>
        <nav className="mt-6 grid gap-1">
          {NAV.map((n) => {
            const active = isActive(path, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "relative flex h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition",
                  n.primary ? "mt-1 mb-1 bg-action text-white shadow-[0_10px_24px_-12px_rgba(0,64,255,0.8)] hover:bg-action-ink" : active ? "text-ink" : "text-ink-2 hover:text-ink",
                )}
              >
                {active && !n.primary && (
                  <motion.span layoutId="rail" className="absolute inset-0 rounded-xl bg-line-2" transition={{ type: "spring", bounce: 0.15, duration: 0.5 }} />
                )}
                <Icon d={n.icon} className="relative" />
                <span className="relative">{n.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto grid gap-1">
          {isStaff && (
            <Link href="/admin" className="flex h-10 items-center rounded-xl px-3 text-[13px] text-ink-2 hover:bg-line-2 hover:text-ink">
              Ir al sistema del equipo →
            </Link>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-canvas/80 px-4 backdrop-blur-xl lg:hidden">
          <Link href="/app">
            <Logo />
          </Link>
          <span className="max-w-[50%] truncate text-[12px] text-ink-2">{orgName}</span>
        </header>
        <main className="flex-1 pb-28 lg:pb-12">{children}</main>
      </div>

      <nav className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-[22px] border border-white/60 bg-surface/85 p-1.5 shadow-[0_18px_40px_-18px_rgba(3,13,28,0.45)] backdrop-blur-2xl lg:hidden" style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}>
        {NAV.map((n) => {
          const active = isActive(path, n.href);
          return (
            <Link key={n.href} href={n.href} className="relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10.5px] font-medium">
              {n.primary ? (
                <span className="grid size-11 -mt-5 place-items-center rounded-2xl bg-action text-white shadow-[0_12px_24px_-8px_rgba(0,64,255,0.9)]">
                  <Icon d={n.icon} />
                </span>
              ) : (
                <>
                  {active && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-2xl bg-line-2" transition={{ type: "spring", bounce: 0.15, duration: 0.45 }} />}
                  <Icon d={n.icon} className={cx("relative", active ? "text-ink" : "text-ink-2")} />
                </>
              )}
              <span className={cx("relative", active || n.primary ? "text-ink" : "text-ink-2")}>{n.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
