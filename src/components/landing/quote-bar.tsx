"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { cx } from "@/components/ui";

const ORIGENES = [
  { v: "CN", label: "China" },
  { v: "TR", label: "Turquía" },
  { v: "", label: "Aún no sé" },
];

const QUE = [
  { v: "se_que_quiero", label: "Un producto que ya sé" },
  { v: "foto_o_enlace", label: "Algo de una foto o enlace" },
  { v: "reponer", label: "Lo que ya vendo" },
  { v: "marca_propia", label: "Mi propia marca" },
  { v: "kilo", label: "Ropa por kilo" },
];

/** Buscador de cotización: dos elecciones y un botón. Lleva al formulario ya preparado. */
export function QuoteBar({ tone = "light" }: { tone?: "light" | "dark" }) {
  const router = useRouter();
  const [origen, setOrigen] = useState("CN");
  const [que, setQue] = useState("se_que_quiero");
  const id = useId();
  const go = () => {
    const p = new URLSearchParams();
    if (origen) p.set("origen", origen);
    if (que === "kilo") p.set("kilo", "1");
    else p.set("entrada", que);
    router.push(`/app/traer?${p.toString()}`);
  };
  const dark = tone === "dark";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
      className={cx(
        "grid w-full gap-1.5 rounded-[28px] p-1.5 sm:grid-cols-[1fr_1.3fr_auto] sm:rounded-full",
        dark ? "bg-white/10 backdrop-blur-xl" : "bg-white shadow-[0_0_0_1px_rgba(16,17,20,0.06),0_30px_60px_-30px_rgba(3,13,28,0.35)]",
      )}
    >
      <Field id={`${id}-o`} label="Desde" dark={dark}>
        <select
          id={`${id}-o`}
          value={origen}
          onChange={(e) => setOrigen(e.target.value)}
          className="peer w-full appearance-none bg-transparent text-[16px] font-semibold outline-none"
        >
          {ORIGENES.map((o) => (
            <option key={o.v} value={o.v} className="text-ink">
              {o.label}
            </option>
          ))}
        </select>
      </Field>
      <Field id={`${id}-q`} label="Qué quieres traer" dark={dark} divider>
        <select
          id={`${id}-q`}
          value={que}
          onChange={(e) => setQue(e.target.value)}
          className="w-full appearance-none bg-transparent text-[16px] font-semibold outline-none"
        >
          {QUE.map((o) => (
            <option key={o.v} value={o.v} className="text-ink">
              {o.label}
            </option>
          ))}
        </select>
      </Field>
      <button
        type="submit"
        className="group inline-flex h-14 items-center justify-center gap-2 rounded-[22px] bg-action px-8 text-[16px] font-semibold text-white shadow-[0_14px_30px_-12px_rgba(0,64,255,0.9)] transition hover:bg-action-ink active:scale-[0.98] sm:h-auto sm:rounded-full"
      >
        Cotizar
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="transition-transform duration-300 group-hover:translate-x-1"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </form>
  );
}

function Field({ id, label, dark, divider, children }: { id: string; label: string; dark: boolean; divider?: boolean; children: React.ReactNode }) {
  return (
    <label
      htmlFor={id}
      className={cx(
        "relative flex cursor-pointer flex-col justify-center rounded-[22px] px-5 py-2.5 transition sm:rounded-full",
        dark ? "text-white hover:bg-white/10" : "bg-mist/60 text-ink hover:bg-mist sm:bg-transparent",
        divider && "sm:before:absolute sm:before:inset-y-3 sm:before:-left-[3px] sm:before:w-px sm:before:bg-black/10",
      )}
    >
      <span className={cx("label", dark ? "text-white/55" : "text-ink-2")}>{label}</span>
      <span className="flex items-center gap-2">
        {children}
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          className="pointer-events-none -ml-6 shrink-0 opacity-50"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </span>
    </label>
  );
}
