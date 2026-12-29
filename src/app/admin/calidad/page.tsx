import type { Metadata } from "next";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, Fila, Lista, NotaFuente, Pill, Tarjeta } from "@/components/negocio/piezas";
import { cuando } from "@/lib/negocio-ejemplo";
import { negocio } from "@/lib/negocio-real";

export const metadata: Metadata = { title: "Calidad" };

const ESTADO = {
  programada: ["Programada", "pending"],
  aprobada: ["Aprobada", "progress"],
  con_notas: ["Con notas", "review"],
  rechazada: ["Rechazada", "action"],
} as const;

export default async function Calidad() {
  const n = await negocio();
  const ops = n.ops.filter((o) => o.calidad);
  const programadas = ops.filter((o) => o.calidad!.estado === "programada");
  const hechas = ops.filter((o) => o.calidad!.estado !== "programada").sort((a, b) => b.calidad!.fecha.localeCompare(a.calidad!.fecha));

  return (
    <>
      <Encabezado
        label="Operación · Calidad"
        titulo={`${programadas.length} ${programadas.length === 1 ? "revisión" : "revisiones"} por hacer`}
        acento={`${hechas.length} ya revisadas`}
        negocio={n}
      />
      <Cuerpo error={n.error}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2">
          {[
            ["Por revisar antes de pagar el saldo a la fábrica", programadas],
            ["Revisadas", hechas],
          ].map(([t, lista], i) => (
            <Reveal key={t as string} delay={i * 0.05}>
              <Tarjeta titulo={t as string}>
                <Lista>
                  {(lista as typeof ops).map((o) => {
                    const [label, tono] = ESTADO[o.calidad!.estado];
                    return (
                      <Fila
                        key={o.codigo}
                        href={`/admin/operaciones/${o.codigo}`}
                        tono={tono}
                        titulo={`${o.producto} · ${o.codigo}`}
                        sub={
                          <>
                            {n.proveedor(o.proveedorId)?.nombre} · {n.cliente(o.clienteId).nombre} · {o.calidad!.quien}
                            <span className="mt-1 block text-ink">{o.calidad!.nota}</span>
                          </>
                        }
                        derecha={<Pill tono={tono}>{o.calidad!.estado === "programada" ? cuando(o.calidad!.fecha) : label}</Pill>}
                      />
                    );
                  })}
                </Lista>
              </Tarjeta>
            </Reveal>
          ))}
        </div>
        <NotaFuente n={n} />
      </Cuerpo>
    </>
  );
}
