import type { Metadata } from "next";
import Link from "next/link";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Barra, Dato, Encabezado, Fila, Lista, NotaFuente, Tarjeta, VerTodo } from "@/components/negocio/piezas";
import {
  aprobada,
  cobrosPendientes,
  costoTotal,
  cuando,
  gananciaFirme,
  margen,
  pagosFabricaPendientes,
  pct,
  pesos,
  pesosCorto,
  precio,
  resumen,
} from "@/lib/negocio-ejemplo";
import { negocio } from "@/lib/negocio-real";

export const metadata: Metadata = { title: "Cobros y ganancia" };

export default async function Dinero() {
  const n = await negocio();
  const ops = n.ops;
  const r = resumen(ops);
  const cobros = cobrosPendientes(ops).sort((a, b) => a.dias - b.dias);
  const pagos = pagosFabricaPendientes(ops).sort((a, b) => a.dias - b.dias);
  const conPrecio = ops
    .filter(aprobada)
    .sort((a, b) => (gananciaFirme(b) ?? Number.NEGATIVE_INFINITY) - (gananciaFirme(a) ?? Number.NEGATIVE_INFINITY) || a.codigo.localeCompare(b.codigo));
  // Vendes, Te cuesta y Ganas miden las mismas operaciones: las de costos completos.
  const firmes = conPrecio.filter((o) => gananciaFirme(o) !== undefined);
  const vendesFirme = firmes.reduce((a, o) => a + (precio(o) ?? 0), 0);
  const costos = firmes.reduce((a, o) => a + costoTotal(o.costos), 0);

  return (
    <>
      <Encabezado label="Dinero" titulo={`Te deben ${pesosCorto(r.teDeben)} hoy`} acento={`${pesosCorto(r.vencido)} ya vencido`} negocio={n} />
      <Cuerpo error={n.error}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-12">
          <Reveal className="lg:col-span-12">
            <Tarjeta>
              <div className="grid grid-cols-2 gap-x-3 gap-y-4 px-1 py-1 sm:grid-cols-4">
                <Dato k="Vendido (operaciones aprobadas)" v={pesos(r.ventas)} />
                <Dato k="Ya cobrado" v={pesos(r.cobrado)} />
                <Dato k="Por cobrar más adelante" v={pesos(r.porCobrarDespues)} />
                <Dato k="Debes a fábricas" v={pesos(r.debesFabricas)} />
              </div>
            </Tarjeta>
          </Reveal>

          <Reveal delay={0.04} className="lg:col-span-6">
            <Tarjeta id="te-deben" titulo="Cobros a clientes" accion={<VerTodo href="/admin/pagos">Comprobantes</VerTodo>}>
              <Lista>
                {cobros.map((c) => (
                  <Fila
                    key={c.op.codigo + c.concepto}
                    href={`/admin/operaciones/${c.op.codigo}`}
                    tono={c.dias < 0 ? "action" : c.dias === 0 ? "pending" : "muted"}
                    titulo={`${n.cliente(c.op.clienteId).nombre} · ${c.concepto}`}
                    sub={`${c.op.codigo} · ${c.op.producto} · ${c.cuando ? c.cuando.toLowerCase() : c.dias < 0 ? `vencido hace ${-c.dias} días` : c.dias === 0 ? "vence hoy" : `vence ${cuando(c.fecha)}`}`}
                    derecha={<span className="tabular text-[14.5px] font-semibold">{pesos(c.monto)}</span>}
                  />
                ))}
              </Lista>
              <p className="mt-3 px-2 text-[12px] leading-snug text-ink-2">
                Un cobro se marca como cobrado solo cuando Finanzas revisa el comprobante. En «Comprobantes» están los que mandan los clientes de verdad.
              </p>
            </Tarjeta>
          </Reveal>

          <Reveal delay={0.06} className="lg:col-span-6">
            <Tarjeta id="fabricas" titulo="Pagos a fábricas">
              <Lista>
                {pagos.map((p) => (
                  <Fila
                    key={p.op.codigo + p.concepto}
                    href={`/admin/operaciones/${p.op.codigo}`}
                    tono="review"
                    titulo={`${n.proveedor(p.op.proveedorId)?.nombre} · ${p.concepto}`}
                    sub={`${p.op.codigo} · ${p.op.producto} · ${p.cuando ? p.cuando.toLowerCase() : `toca ${cuando(p.fecha)}`}`}
                    derecha={<span className="tabular text-[14.5px] font-semibold">{pesos(p.monto)}</span>}
                  />
                ))}
              </Lista>
              <p className="mt-3 px-2 text-[12px] leading-snug text-ink-2">El saldo a la fábrica se paga cuando la revisión de calidad sale bien.</p>
            </Tarjeta>
          </Reveal>

          <Reveal delay={0.06} className="lg:col-span-12">
            <Tarjeta id="ganancia" titulo="Ganancia por operación">
              <div className="grid grid-cols-3 gap-2 px-1 pb-3">
                <Dato k="Vendes" v={pesosCorto(vendesFirme)} />
                <Dato k="Te cuesta" v={pesosCorto(costos)} />
                <Dato
                  k="Ganas"
                  v={
                    <span className="text-progress-ink">
                      {pesosCorto(r.ganancia)} · {pct(r.margen)}
                    </span>
                  }
                />
              </div>
              {r.sinCostos > 0 && (
                <p className="px-1 pb-3 text-[12.5px] leading-snug text-pending-ink">
                  {r.sinCostos === 1 ? "Una operación tiene" : `${r.sinCostos} operaciones tienen`} costos incompletos y no{" "}
                  {r.sinCostos === 1 ? "entra" : "entran"} en estos totales hasta que los anotes.
                </p>
              )}
              <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[560px] text-[13.5px]">
                  <thead>
                    <tr className="text-left text-[11.5px] font-semibold text-ink-2">
                      <th className="py-2 pl-2 font-semibold">Operación</th>
                      <th className="py-2 text-right font-semibold">Precio</th>
                      <th className="py-2 text-right font-semibold">Costo</th>
                      <th className="py-2 text-right font-semibold">Ganancia</th>
                      <th className="w-[28%] py-2 pl-4 font-semibold">Cómo se cobra</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mist">
                    {conPrecio.map((o) => (
                      <tr key={o.codigo}>
                        <td className="py-2.5 pl-2">
                          <Link href={`/admin/operaciones/${o.codigo}`} className="font-semibold hover:text-action">
                            {o.producto}
                          </Link>
                          <span className="block text-[12px] text-ink-2">
                            {o.codigo} · {n.cliente(o.clienteId).nombre}
                          </span>
                        </td>
                        <td className="tabular py-2.5 text-right">{pesos(precio(o)!)}</td>
                        <td className="tabular py-2.5 text-right text-ink-2">{pesos(costoTotal(o.costos))}</td>
                        <td className="tabular py-2.5 text-right font-semibold text-progress-ink">
                          {gananciaFirme(o) !== undefined ? (
                            <>
                              {pesos(gananciaFirme(o)!)} <span className="text-[11.5px] font-medium text-ink-2">{pct(margen(o) ?? 0)}</span>
                            </>
                          ) : (
                            <span className="text-[12px] text-pending-ink">{o.faltaCosto ?? "Faltan costos"}</span>
                          )}
                        </td>
                        <td className="py-2.5 pl-4">
                          <span className="block text-[12px] text-ink-2">{o.modoGanancia === "servicio" ? "Servicio aparte" : "Dentro del precio"}</span>
                          <Barra valor={margen(o) ?? 0} className="mt-1" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 px-2 text-[12px] leading-snug text-ink-2">
                {n.fuente === "ejemplo" ? "Los márgenes son de ejemplo, no una recomendación. " : ""}El cliente nunca ve costo ni ganancia.
              </p>
            </Tarjeta>
          </Reveal>
        </div>
        <NotaFuente n={n} />
      </Cuerpo>
    </>
  );
}
