import type { Metadata } from "next";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, Fila, Lista, NotaEjemplo, Pill, Tarjeta } from "@/components/negocio/piezas";
import { PROVEEDORES, aprobada, operaciones, pesos } from "@/lib/negocio-ejemplo";

export const metadata: Metadata = { title: "Proveedores" };

export default function Proveedores() {
  const ops = operaciones();
  const grupos = (["China", "Turquía"] as const).map((pais) => ({ pais, lista: PROVEEDORES.filter((p) => p.pais === pais) }));

  return (
    <>
      <Encabezado label="Red · Proveedores" titulo={`${PROVEEDORES.length} fábricas con las que trabajas`} acento="China y Turquía" ejemplo />
      <Cuerpo>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2">
          {grupos.map((g, i) => (
            <Reveal key={g.pais} delay={i * 0.05}>
              <Tarjeta titulo={g.pais}>
                <Lista>
                  {g.lista.map((p) => {
                    const suyas = ops.filter((o) => o.proveedorId === p.id);
                    const comprado = suyas.filter(aprobada).reduce((a, o) => a + (o.costos?.producto ?? 0), 0);
                    return (
                      <Fila
                        key={p.id}
                        href={suyas[0] ? `/admin/operaciones/${suyas[0].codigo}` : undefined}
                        tono="ink"
                        titulo={p.nombre}
                        sub={`${p.ciudad} · ${p.giro} · ${suyas.length ? suyas.map((o) => o.codigo).join(", ") : "sin operaciones aún"}`}
                        derecha={
                          suyas.length ? <span className="tabular text-[13.5px] font-semibold">{pesos(comprado)}</span> : <Pill tono="pending">Nueva</Pill>
                        }
                      />
                    );
                  })}
                </Lista>
              </Tarjeta>
            </Reveal>
          ))}
        </div>
        <NotaEjemplo>Fábricas de ejemplo con nombres genéricos. No son proveedores reales ni recomendados.</NotaEjemplo>
      </Cuerpo>
    </>
  );
}
