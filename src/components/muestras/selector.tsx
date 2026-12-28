"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

const nada = () => () => {};

const OPCIONES = [
  { href: "/muestras/unida", n: "4", t: "Unida" },
  { href: "/muestras/1", n: "1", t: "Tu contenedor" },
  { href: "/muestras/2", n: "2", t: "El mundo" },
  { href: "/muestras/3", n: "3", t: "Arma tu carga" },
];

/** Barra flotante para cambiar entre las tres portadas de muestra. No forma parte del diseño. */
export function Selector() {
  const path = usePathname();
  const limpio = useSyncExternalStore(
    nada,
    () => new URLSearchParams(window.location.search).has("limpio"),
    () => false,
  );
  if (path === "/muestras" || limpio) return null;
  return (
    <nav
      aria-label="Opciones de portada"
      className="fixed inset-x-0 top-3 z-50 mx-auto flex w-fit items-center gap-1 rounded-full bg-[#101114]/85 p-1 text-[12px] text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,0.5)] backdrop-blur-md"
      style={{ fontFamily: "Inter Variable, system-ui, sans-serif" }}
    >
      <span className="hidden px-3 text-white/60 sm:inline">Opción</span>
      {OPCIONES.map((o) => {
        const on = path === o.href;
        return (
          <Link
            key={o.href}
            href={o.href}
            aria-current={on ? "page" : undefined}
            className={`flex h-8 items-center gap-2 rounded-full px-3.5 font-semibold transition ${on ? "bg-white text-[#101114]" : "text-white/75 hover:text-white"}`}
          >
            {o.n}
            <span className={on ? "" : "hidden sm:inline"}>{o.t}</span>
          </Link>
        );
      })}
    </nav>
  );
}
