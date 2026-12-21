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
    <div className="flex min-h-dvh flex-1 flex-col bg-[#F4F5F7]">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#0B0C0E]/95 text-white backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-5 sm:h-[72px] sm:px-8">
          <Link href="/app" aria-label="Inicio">
            <Logo tone="white" />
          </Link>
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV.filter((n) => !n.primary).map((n) => {
              const active = isActive(path, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cx("relative flex h-10 items-center px-4 text-[14px] font-semibold transition", active ? "text-white" : "text-white/55 hover:text-white")}
                >
                  {n.label}
                  {active && <motion.span layoutId="nav-line" className="absolute inset-x-4 -bottom-[15px] h-[2px] rounded-full bg-[#3D6BFF]" transition={{ type: "spring", bounce: 0.15, duration: 0.5 }} />}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            {isStaff && (
              <Link href="/admin" className="hidden h-10 items-center rounded-full px-4 text-[13px] font-semibold text-white/60 hover:text-white md:inline-flex">
                Equipo
              </Link>
            )}
            <span className="hidden max-w-[200px] items-center gap-2 rounded-full bg-white/[0.07] py-1 pl-1 pr-3 md:flex" title={`${orgName}${readOnly ? " · solo lectura" : ""}`}>
              <span className="grid size-8 place-items-center rounded-full bg-white text-[12px] font-bold text-ink">{initials(userName)}</span>
              <span className="truncate text-[13px] font-medium text-white/80">{orgName}</span>
            </span>
            <Link
              href="/app/traer"
              className="hidden h-11 items-center gap-2 rounded-full bg-action px-5 text-[14px] font-semibold text-white transition hover:bg-[#2D5BFF] active:scale-[0.97] sm:inline-flex"
            >
              Cotizar
              <Icon d="M5 12h14M13 6l6 6-6 6" className="size-[18px]" />
            </Link>
            <Link href="/app/cuenta" aria-label="Cuenta" className="grid size-10 place-items-center rounded-full bg-white text-[12px] font-bold text-ink md:hidden">
              {initials(userName)}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-32 lg:pb-16">{children}</main>

      <nav
        className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 items-center rounded-[24px] bg-[#0B0C0E]/95 p-1.5 text-white shadow-[0_20px_40px_-14px_rgba(3,13,28,0.6)] backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}
      >
        {NAV.map((n) => {
          const active = isActive(path, n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative flex flex-col items-center gap-1 rounded-[18px] py-2 text-[11px] font-semibold",
                n.primary ? "bg-action text-white" : active ? "text-white" : "text-white/50",
              )}
            >
              {active && !n.primary && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-[18px] bg-white/10" transition={{ type: "spring", bounce: 0.15, duration: 0.45 }} />}
              <Icon d={n.icon} className="relative size-5" />
              <span className="relative">{n.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
