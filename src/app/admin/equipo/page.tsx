import type { Metadata } from "next";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, NotaFuente, Pill, Tarjeta } from "@/components/negocio/piezas";
import { negocio } from "@/lib/negocio-real";

export const metadata: Metadata = { title: "Equipo y permisos" };

export default async function Equipo() {
  const n = await negocio();
  const ops = n.ops;
  return (
    <>
      <Encabezado label="Ajustes · Equipo y permisos" titulo={`${n.equipo.length} personas, cada una con su parte`} negocio={n} />
      <Cuerpo error={n.error}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {n.equipo.map((p, i) => {
            const pendientes = ops.filter((o) => o.siguiente && (o.siguiente.quien === p.nombre || p.rol.startsWith(o.siguiente.quien))).length;
            return (
              <Reveal key={p.id} delay={i * 0.03}>
                <Tarjeta className="h-full">
                  <div className="flex items-center gap-3 px-1">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-[15px] font-semibold text-white">{p.nombre[0]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">{p.nombre}</span>
                      <span className="block text-[12.5px] text-ink-2">{p.rol}</span>
                    </span>
                    {n.fuente === "ejemplo" && pendientes > 0 && (
                      <Pill tono="pending">
                        {pendientes} {pendientes === 1 ? "pendiente" : "pendientes"}
                      </Pill>
                    )}
                  </div>
                  <ul className="mt-3 grid gap-1.5 px-1 text-[13.5px]">
                    {p.puede.map((x) => (
                      <li key={x} className="flex gap-2">
                        <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-progress" />
                        {x}
                      </li>
                    ))}
                  </ul>
                </Tarjeta>
              </Reveal>
            );
          })}
        </div>
        <NotaFuente n={n}>
          Equipo de ejemplo. En la versión real, los permisos los guarda la base de datos: hoy existen los papeles Dirección, Asesor y Finanzas.
        </NotaFuente>
      </Cuerpo>
    </>
  );
}
