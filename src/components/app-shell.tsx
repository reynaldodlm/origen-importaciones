"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Logo, cx } from "@/components/ui";

const NAV = [
  { href: "/app", label: "Inicio", icon: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/app/operaciones", label: "Pedidos", icon: "M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9" },
  { href: "/app/traer", label: "Cotizar", icon: "M12 5v14M5 12h14", primary: true },
  { href: "/app/pagos", label: "Pagos", icon: "M3 7h18v10H3zM3 11h18" },
  { href: "/app/cuenta", label: "Cuenta", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0" },
];

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cx("size-[22px]", className)}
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
  // En Cotizar solo quedan Atrás y Seguir abajo; el menú volvería a tapar el contenido.
  const enFlujo = path.startsWith("/app/traer");
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-[#F3F1E4]">
      <header className="sticky top-0 z-30 border-b border-[#E3DDC8]/70 bg-[#F3F1E4]/85 text-ink backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-5 sm:h-[72px] sm:px-8">
          <Link href="/app" aria-label="Inicio">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV.filter((n) => !n.primary).map((n) => {
              const active = isActive(path, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cx("relative flex h-10 items-center px-4 text-[14px] font-semibold transition", active ? "text-ink" : "text-ink-2 hover:text-ink")}
                >
                  {n.label}
                  {active && (
                    <motion.span
                      layoutId="nav-line"
                      className="absolute inset-x-4 -bottom-[15px] h-[2px] rounded-full bg-action"
                      transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            {isStaff && (
              <Link href="/admin" className="hidden h-10 items-center rounded-full px-4 text-[13px] font-semibold text-ink-2 hover:text-ink md:inline-flex">
                Equipo
              </Link>
            )}
            <span
              className="hidden max-w-[200px] items-center gap-2 rounded-full bg-[#ECE8DA] py-1 pl-1 pr-3 md:flex"
              title={`${orgName}${readOnly ? " · solo lectura" : ""}`}
            >
              <span className="grid size-8 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">{initials(userName)}</span>
              <span className="truncate text-[13px] font-medium text-ink">{orgName}</span>
            </span>
            <Link
              href="/app/traer"
              className="hidden h-11 items-center gap-2 rounded-full bg-action px-5 text-[14px] font-semibold text-white transition hover:bg-[#C94812] active:scale-[0.97] sm:inline-flex"
            >
              Cotizar
              <Icon d="M5 12h14M13 6l6 6-6 6" className="size-[18px]" />
            </Link>
            <Link
              href="/app/cuenta"
              aria-label="Cuenta"
              className="grid size-10 place-items-center rounded-full bg-ink text-[12px] font-bold text-white md:hidden"
            >
              {initials(userName)}
            </Link>
          </div>
        </div>
      </header>

      <main className={cx("flex-1 lg:pb-16", enFlujo ? "pb-6" : "pb-32")}>{children}</main>

      <nav
        className={cx(
          "fixed inset-x-3 bottom-3 z-40 grid-cols-5 items-center rounded-[24px] border border-[#E3DDC8] bg-white/95 p-1.5 text-ink shadow-[0_16px_36px_-16px_rgba(3,13,28,0.35)] backdrop-blur-xl lg:hidden",
          enFlujo ? "hidden" : "grid",
        )}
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
                n.primary ? "bg-action text-white" : active ? "text-ink" : "text-ink-2",
              )}
            >
              {active && !n.primary && (
                <motion.span
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-[18px] bg-[#ECE8DA]"
                  transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
                />
              )}
              <Icon d={n.icon} className="relative size-5" />
              <span className="relative">{n.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
