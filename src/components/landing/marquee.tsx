import { Icon } from "@/components/icons";

const WORDS = ["Búsqueda de proveedor", "Muestras", "Inspección", "Consolidación", "Embarque", "Aduana", "Entrega en tu bodega", "Ropa por kilo"];

export function Marquee() {
  const row = (
    <div className="flex shrink-0 items-center gap-10 pr-10">
      {WORDS.map((w) => (
        <span key={w} className="flex items-center gap-10 whitespace-nowrap">
          <span className="text-[22px] font-medium tracking-[-0.02em] text-ink sm:text-[28px]">{w}</span>
          <Icon.Spark size={18} className="text-ink-2/40" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative overflow-hidden border-y border-line bg-surface py-6" aria-label={WORDS.join(", ")}>
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-[linear-gradient(90deg,#fff,transparent)]" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-[linear-gradient(270deg,#fff,transparent)]" />
      <div className="marquee flex w-max" aria-hidden>
        {row}
        {row}
      </div>
    </div>
  );
}
