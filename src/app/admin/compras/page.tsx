import type { Metadata } from "next";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, EtapaPill, Fila, Lista, NotaFuente, Pill, Tarjeta, Vacio } from "@/components/negocio/piezas";
import { cuando, etapaIdx, fechaCorta, pesos, suma } from "@/lib/negocio-ejemplo";
import { negocio } from "@/lib/negocio-real";

export const metadata: Metadata = { title: "Compras" };

export default async function Compras() {
  const n = await negocio();
  const ops = n.ops;
  const buscando = ops.filter((o) => o.etapa === "proveedores" || o.etapa === "solicitud");
  const ordenes = ops.filter((o) => o.proveedorId && etapaIdx(o.etapa) >= etapaIdx("anticipo") && etapaIdx(o.etapa) <= etapaIdx("calidad"));
  const porPagar = ordenes.flatMap((o) => o.pagosFabrica.filter((p) => p.estado === "pendiente").map((p) => ({ ...p, op: o })));

  return (
    <>
      <Encabezado label="Operación · Compras" titulo={`${ordenes.length} órdenes con fábricas`} acento={`${buscando.length} por cotizar`} negocio={n} />
      <Cuerpo error={n.error}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <Tarjeta titulo="Órdenes abiertas">
              <Lista>
                {ordenes.map((o) => {
                  const p = n.proveedor(o.proveedorId)!;
                  const pagado = suma(o.pagosFabrica.filter((x) => x.estado === "pagado"));
                  return (
                    <Fila
                      key={o.codigo}
                      href={`/admin/operaciones/${o.codigo}`}
                      tono={o.pagosFabrica.some((x) => x.estado === "pendiente") ? "review" : "progress"}
                      titulo={
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          {o.producto} <EtapaPill etapa={o.etapa} />
                        </span>
                      }
                      sub={`${o.codigo} · ${p.nombre}, ${p.ciudad} ${o.cantidad ? `· ${o.cantidad}` : ""}${o.produccion ? ` · lista ${fechaCorta(o.produccion.lista)}` : ""}`}
                      derecha={
                        <span>
                          <span className="block tabular text-[14px] font-semibold">{pesos(o.costos?.producto ?? 0)}</span>
                          <span className="block text-[11.5px] text-ink-2">pagado {pesos(pagado)}</span>
                        </span>
                      }
                    />
                  );
                })}
              </Lista>
            </Tarjeta>
          </Reveal>
          <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-3 lg:col-span-5">
            <Reveal delay={0.05}>
              <Tarjeta titulo="Pagos a fábricas por hacer">
                {porPagar.length ? (
                  <Lista>
                    {porPagar.map((x) => (
                      <Fila
                        key={x.op.codigo + x.concepto}
                        href={`/admin/operaciones/${x.op.codigo}`}
                        tono="review"
                        titulo={`${x.concepto} · ${x.op.codigo}`}
                        sub={`${n.proveedor(x.op.proveedorId)?.nombre} · ${x.cuando ?? cuando(x.fecha)}`}
                        derecha={<span className="tabular text-[14px] font-semibold">{pesos(x.monto)}</span>}
                      />
                    ))}
                  </Lista>
                ) : (
                  <Vacio>No hay pagos pendientes a fábricas.</Vacio>
                )}
              </Tarjeta>
            </Reveal>
            <Reveal delay={0.08}>
              <Tarjeta titulo="Buscando o por cotizar">
                <Lista>
                  {buscando.map((o) => (
                    <Fila
                      key={o.codigo}
                      href={`/admin/operaciones/${o.codigo}`}
                      tono={o.etapa === "solicitud" ? "action" : "pending"}
                      titulo={o.producto}
                      sub={`${o.codigo} · ${n.cliente(o.clienteId).nombre} · ${o.comparando ? `comparando ${o.comparando} fábricas` : "sin asignar"}`}
                      derecha={<Pill tono={o.etapa === "solicitud" ? "action" : "pending"}>{o.pais}</Pill>}
                    />
                  ))}
                </Lista>
              </Tarjeta>
            </Reveal>
          </div>
        </div>
        <NotaFuente n={n} />
      </Cuerpo>
    </>
  );
}
