import { Trailer } from "@/components/portada/vehiculos";
import { cx } from "@/components/ui";

/** El tráiler de la portada, dibujado en código, con su código de envío pintado en la caja. */
export function VistaCamion({
  codigo,
  tone = "azul",
  dark,
  className,
}: {
  codigo: string;
  tone?: "azul" | "gris" | "naranja" | "plata" | "blanco";
  dark?: boolean;
  className?: string;
}) {
  return (
    <div className={cx("relative isolate overflow-hidden", dark ? "bg-[#14161A]" : "bg-[#F1F2F4]", className)}>
      <div className={cx("absolute inset-x-0 bottom-[16%] h-px", dark ? "bg-white/10" : "bg-ink/10")} aria-hidden />
      <div
        className={cx("absolute inset-x-0 bottom-[10%] h-[3px]", dark ? "opacity-25" : "opacity-30")}
        style={{ backgroundImage: `repeating-linear-gradient(90deg, ${dark ? "#fff" : "#101114"} 0 28px, transparent 28px 56px)` }}
        aria-hidden
      />
      <div className="absolute inset-x-[4%] bottom-[14%]">
        <Trailer tone={tone} codigo={codigo} />
      </div>
      <span
        className={cx(
          "absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur",
          dark ? "bg-white/10 text-white/70" : "bg-white/80 text-ink-2",
        )}
      >
        Vista ilustrativa
      </span>
    </div>
  );
}
