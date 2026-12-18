"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Logo, cx } from "@/components/ui";

const LINKS = [
  { href: "#rutas", label: "Rutas" },
  { href: "#como", label: "Cómo funciona" },
  { href: "#kilo", label: "Ropa por kilo" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={cx(
        "fixed inset-x-0 top-0 z-50 transition-[background,box-shadow] duration-500",
        scrolled || open ? "bg-white/85 shadow-[0_1px_0_rgba(16,17,20,0.06)] backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-5 sm:h-[72px] sm:px-8">
        <Link href="/" aria-label="Inicio">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-8 text-[14px] font-medium text-ink-2 md:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="transition hover:text-ink">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/app/operaciones"
            className="hidden h-10 items-center rounded-full px-4 text-[14px] font-medium text-ink transition hover:bg-mist sm:inline-flex"
          >
            Rastrear
          </Link>
          <Link
            href="/entrar"
            className="hidden h-10 items-center rounded-full px-4 text-[14px] font-medium text-ink transition hover:bg-mist sm:inline-flex"
          >
            Entrar
          </Link>
          <Link
            href="/app/traer"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-action px-5 text-[14px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(0,64,255,0.9)] transition hover:bg-action-ink active:scale-[0.97]"
          >
            Cotizar
          </Link>
          <button
            type="button"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid size-10 place-items-center rounded-full bg-mist md:hidden"
          >
            <span className="relative block h-3 w-4">
              <span className={cx("absolute left-0 h-[2px] w-4 bg-ink transition", open ? "top-[5px] rotate-45" : "top-0")} />
              <span className={cx("absolute left-0 top-[5px] h-[2px] w-4 bg-ink transition", open && "opacity-0")} />
              <span className={cx("absolute left-0 h-[2px] w-4 bg-ink transition", open ? "top-[5px] -rotate-45" : "top-[10px]")} />
            </span>
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden md:hidden"
          >
            <div className="flex flex-col gap-1 px-5 pb-5">
              {[...LINKS, { href: "/app/operaciones", label: "Rastrear mi envío" }, { href: "/entrar", label: "Entrar" }].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="cond-soft rounded-2xl px-3 py-3 text-[26px] text-ink transition hover:bg-mist"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
