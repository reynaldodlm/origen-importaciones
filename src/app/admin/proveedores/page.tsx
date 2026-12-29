import type { Metadata } from "next";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, Fila, Lista, NotaFuente, Pill, Tarjeta } from "@/components/negocio/piezas";
import { aprobada, pesos } from "@/lib/negocio-ejemplo";
import { negocio } from "@/lib/negocio-real";
import { requireStaff } from "@/lib/session";
import { NuevoProveedor } from "@/components/negocio/directorio";

export const metadata: Metadata = { title: "Proveedores" };

export default async function Proveedores() {
  const n = await negocio();
  const ops = n.ops;
  const paises = [...new Set(["China", "Turquía", ...n.proveedores.map((p) => p.pais)])];
  const grupos = paises.map((pais) => ({ pais, lista: n.proveedores.filter((p) => p.pais === pais) })).filter((g) => g.lista.length || n.fuente === "ejemplo");
  const s = await requireStaff();
  const puede = n.fuente === "real" && !n.faltaBase && s.staffRoles.some((r) => ["direccion", "compras", "sourcing", "asesor"].includes(r));

  return (
    <>
      <Encabezado
        label="Red · Proveedores"
        titulo={
          n.proveedores.length
            ? `${n.proveedores.length} ${n.proveedores.length === 1 ? "fábrica" : "fábricas"} con las que trabajas`
            : "Aún sin fábricas guardadas"
        }
        acento={n.proveedores.length ? "China y Turquía" : undefined}
        negocio={n}
      />
      <Cuerpo error={n.error}>
        {puede && (
          <Reveal className="mb-3">
            <NuevoProveedor />
          </Reveal>
        )}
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
                          suyas.length && n.veDinero ? (
                            <span className="tabular text-[13.5px] font-semibold">{pesos(comprado)}</span>
                          ) : suyas.length ? undefined : (
                            <Pill tono="pending">Nueva</Pill>
                          )
                        }
                      />
                    );
                  })}
                </Lista>
              </Tarjeta>
            </Reveal>
          ))}
        </div>
        <NotaFuente n={n}>Fábricas de ejemplo con nombres genéricos. No son proveedores reales ni recomendados.</NotaFuente>
      </Cuerpo>
    </>
  );
}
