import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { cx } from "@/components/ui";
import { Barra, Dato, Encabezado, Fila, Flecha, Lista, NotaFuente, Pill, Tarjeta, Vacio } from "@/components/negocio/piezas";
import {
  ETAPAS,
  avanceEnvio,
  costoTotal,
  cuando,
  diasDesdeHoy,
  etapaIdx,
  etapaLabel,
  fechaCorta,
  hoyIso,
  margen,
  pct,
  pesos,
  precio,
  type EtapaId,
  type Operacion,
  gananciaFirme,
} from "@/lib/negocio-ejemplo";
import { negocio, detalleReal } from "@/lib/negocio-real";
import type { Negocio } from "@/lib/negocio";
import { requireStaff } from "@/lib/session";
import { Acciones } from "@/components/negocio/acciones";
import { STAGE_COPY } from "@/lib/brief";
import { STAGE_IDS } from "@/lib/journey";

/** Hasta qué etapa del cliente debería ir, según lo anotado en el panel. */
const CLIENTE_DEBERIA: Partial<Record<EtapaId, string>> = {
  produccion: "en_fabrica",
  calidad: "en_fabrica",
  transito: "en_camino",
  aduana: "aduana",
  almacen: "aduana",
  entregada: "entregada",
};

/** Lo que ve el cliente en su app y si se quedó atrás de lo que anotó el equipo. */
function LoQueVeElCliente({ o }: { o: Operacion }) {
  const ve = o.etapaCliente ?? "solicitud";
  const deberia = CLIENTE_DEBERIA[o.etapa];
  const idx = (x: string) => STAGE_IDS.indexOf(x as (typeof STAGE_IDS)[number]);
  const atras = deberia && idx(ve) < idx(deberia);
  const label = (x: string) => STAGE_COPY[x]?.label ?? ({ solicitud: "Solicitud enviada", alcance: "Alcance definido" } as Record<string, string>)[x] ?? x;
  return (
    <div
      className={cx(
        "flex flex-wrap items-center gap-3 rounded-[24px] p-4 sm:p-5",
        atras ? "bg-action/10 shadow-[inset_0_0_0_1px_rgba(226,90,31,.35)]" : "bg-white shadow-[inset_0_0_0_1px_var(--color-line)]",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-medium text-ink-2">Lo que ve el cliente en su app</span>
        <span className="mt-0.5 block text-[15px] font-semibold leading-snug">
          {atras ? `Todavía ve «${label(ve)}». Lo anotado aquí ya va en «${label(deberia!)}».` : `«${label(ve)}». Va al día con lo anotado.`}
        </span>
        {atras && (
          <span className="mt-1 block text-[12.5px] text-ink-2">
            Registra el avance para que lo vea. Si ese avance pide un pago, se le abre en ese momento.
          </span>
        )}
      </span>
      <Link
        href={`/admin/solicitudes/${o.id}`}
        className={cx("shrink-0 rounded-full px-4 py-2.5 text-[13.5px] font-semibold", atras ? "bg-action text-white" : "bg-mist text-ink")}
      >
        {atras ? "Avisar al cliente" : "Ver su expediente"}
      </Link>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ codigo: string }> }): Promise<Metadata> {
  const n = await negocio();
  const { codigo } = await params;
  const o = n.buscar(codigo);
  return { title: o ? `${o.codigo} · ${o.producto}` : "Operación" };
}

/** Lo que se sabe de cada paso, en una línea. */
function detalle(n: Negocio, o: Operacion, e: EtapaId): string | null {
  const c = n.cliente(o.clienteId);
  switch (e) {
    case "solicitud":
      return o.cantidad ? `${c.nombre} · ${o.cantidad}` : c.nombre;
    case "proveedores":
      return o.proveedorId
        ? `${n.proveedor(o.proveedorId)?.nombre} · ${n.proveedor(o.proveedorId)?.ciudad}`
        : o.comparando
          ? `Comparando ${o.comparando} fábricas`
          : null;
    case "cotizacion":
      return precio(o) ? `${pesos(precio(o)!)} al cliente` : null;
    case "anticipo": {
      const a = o.cobros[0];
      return a ? `${pesos(a.monto)} · ${a.estado === "cobrado" ? `cobrado ${fechaCorta(a.fecha)}` : `por confirmar (${a.cuando ?? cuando(a.fecha)})`}` : null;
    }
    case "produccion":
      return o.produccion ? `${fechaCorta(o.produccion.inicio)} a ${fechaCorta(o.produccion.lista)}` : null;
    case "calidad":
      return o.calidad
        ? `${o.calidad.estado === "programada" ? "Programada" : o.calidad.estado === "aprobada" ? "Aprobada" : o.calidad.estado === "rechazada" ? "Rechazada" : "Aprobada con notas"} · ${fechaCorta(o.calidad.fecha)}`
        : null;
    case "transito":
      return o.envio ? `${o.envio.modo} · sale ${fechaCorta(o.envio.salida)}, llega ${fechaCorta(o.envio.llegada)}` : null;
    case "aduana":
      return o.aduana ? `${o.aduana.agente} · desde ${fechaCorta(o.aduana.desde)}` : null;
    case "almacen":
      return o.almacen ? `${o.almacen.bodega} · ${o.almacen.bultos}` : null;
    case "entregada":
      return o.entrega ? `${fechaCorta(o.entrega.fecha)}${o.entrega.recibio ? ` · recibió ${o.entrega.recibio}` : ""}` : c.ciudad ? `En ${c.ciudad}` : null;
  }
}

export default async function OperacionDetalle({ params }: { params: Promise<{ codigo: string }> }) {
  const n = await negocio();
  const { codigo } = await params;
  if (n.error) {
    return (
      <>
        <Encabezado label={<Link href="/admin/operaciones">← Operaciones</Link>} titulo={codigo} negocio={n} />
        <Cuerpo error={n.error}>{null}</Cuerpo>
      </>
    );
  }
  const o = n.buscar(codigo);
  if (!o) notFound();
  const c = n.cliente(o.clienteId);
  const prov = n.proveedor(o.proveedorId);
  const at = etapaIdx(o.etapa);
  const p = precio(o);
  const costo = costoTotal(o.costos);
  const cobrado = o.cobros.filter((x) => x.estado === "cobrado").reduce((a, x) => a + x.monto, 0);
  // Negocio real: los datos crudos para los formularios (cada uno vuelve a revisar permisos en la base).
  const real = n.fuente === "real" && o.id ? await detalleReal(o.id) : null;
  const s = real ? await requireStaff() : null;
  const veDinero = n.fuente === "ejemplo" || Boolean(real?.sees_money);
  const sugerida = (
    {
      solicitud: "siguiente",
      proveedores: "siguiente",
      cotizacion: "siguiente",
      anticipo: real?.purchase_order ? "pago" : "orden",
      produccion: "calidad",
      calidad: "envio",
      transito: "aduana",
      aduana: "almacen",
      almacen: "entrega",
      entregada: "siguiente",
    } as Record<EtapaId, string>
  )[o.etapa];

  return (
    <>
      <Encabezado
        label={
          <Link href="/admin/operaciones" className="hover:text-ink">
            ← Operaciones · {o.codigo}
          </Link>
        }
        titulo={o.cantidad ? `${o.producto}, ${o.cantidad}` : o.producto}
        acento={etapaLabel(o.etapa)}
        negocio={n}
      >
        <p className="relative mt-3 -ml-3 inline-flex rounded-full bg-[#F3F1E4]/90 px-3 py-1 text-[14px] text-ink-2 backdrop-blur-sm">
          {c.nombre} · {o.origen === o.pais ? o.pais : `${o.origen}, ${o.pais}`} → {o.destino}
        </p>
      </Encabezado>
      <Cuerpo error={n.error}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-12">
          {o.siguiente && (
            <Reveal className="lg:col-span-12">
              <div className={cx("flex items-center gap-4 rounded-[24px] p-4 text-white sm:p-5", diasDesdeHoy(o.siguiente.fecha) < 0 ? "bg-action" : "bg-ink")}>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15">
                  <Flecha size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-medium text-white/75">
                    Lo que sigue · {o.siguiente.quien} · {cuando(o.siguiente.fecha)}
                  </span>
                  <span className="mt-0.5 block text-[16px] font-semibold leading-snug sm:text-[18px]">{o.siguiente.texto}</span>
                </span>
              </div>
            </Reveal>
          )}

          {n.fuente === "real" && o.id && (
            <Reveal delay={0.01} className="lg:col-span-12">
              <LoQueVeElCliente o={o} />
            </Reveal>
          )}

          {real && s && o.id && (
            <Reveal delay={0.02} className="lg:col-span-12">
              <Acciones
                req={o.id}
                roles={s.staffRoles}
                d={real}
                hoy={hoyIso()}
                sugerida={p && !o.costos && real.sees_money ? "costo" : sugerida}
                proveedores={n.proveedores.map((x) => ({ id: x.id, nombre: x.nombre, ciudad: x.ciudad }))}
                especialistas={n.especialistas.map((x) => ({ id: x.id, nombre: x.nombre, papel: x.papel }))}
                equipo={n.equipo.map((x) => ({ id: x.id, nombre: x.nombre, roles: [] }))}
              />
            </Reveal>
          )}

          <Reveal delay={0.04} className="lg:col-span-5">
            <Tarjeta titulo="Paso a paso">
              <ol className="relative grid gap-0.5 px-1">
                {ETAPAS.map((e, i) => {
                  const hecho = i < at || o.etapa === "entregada";
                  const ahora = i === at && o.etapa !== "entregada";
                  const d = i <= at ? detalle(n, o, e.id) : null;
                  return (
                    <li key={e.id} className="relative flex gap-3 pb-3 last:pb-0">
                      {i < ETAPAS.length - 1 && (
                        <span className={cx("absolute left-[11px] top-6 h-[calc(100%-16px)] w-px", hecho ? "bg-progress/50" : "bg-line")} />
                      )}
                      <span
                        className={cx(
                          "relative z-[1] mt-0.5 grid size-[23px] shrink-0 place-items-center rounded-full text-[11px] font-bold",
                          hecho ? "bg-progress text-white" : ahora ? "bg-action text-white ring-4 ring-action/15" : "bg-mist text-ink-2/60",
                        )}
                      >
                        {hecho ? "✓" : i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className={cx("block text-[14px] font-semibold", !hecho && !ahora && "text-ink-2/60")}>{e.label}</span>
                        {d && <span className="block text-[12.5px] leading-snug text-ink-2">{d}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </Tarjeta>
          </Reveal>

          <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-3 lg:col-span-7">
            {!veDinero && (
              <Reveal delay={0.06}>
                <Tarjeta titulo="Dinero">
                  <Vacio>Costos, cobros y pagos a fábrica los ven Dirección, Finanzas, Compras y el asesor de la operación.</Vacio>
                </Tarjeta>
              </Reveal>
            )}
            {veDinero && (
              <>
                <Reveal delay={0.06}>
                  <Tarjeta titulo="Costo y ganancia">
                    {p && o.costos ? (
                      <>
                        <div className="grid grid-cols-3 gap-2 px-1">
                          <Dato k="Cobras" v={pesos(p)} />
                          <Dato k={o.faltaCosto ? "Anotado" : "Te cuesta"} v={pesos(costo)} />
                          <Dato
                            k="Ganas"
                            v={
                              gananciaFirme(o) !== undefined ? (
                                <span className="text-progress-ink">{pesos(gananciaFirme(o)!)}</span>
                              ) : (
                                <span className="text-pending-ink">Incompleta</span>
                              )
                            }
                          />
                        </div>
                        {o.faltaCosto ? (
                          <p className="mx-1 mt-3 rounded-[12px] bg-pending/12 px-3 py-2 text-[12.5px] leading-snug text-pending-ink">
                            {o.faltaCosto}. Sin {o.faltaCosto.includes("flete") && !o.faltaCosto.includes("producto") ? "ese costo" : "esos costos"} la ganancia
                            saldría inflada, así que no se cuenta en los totales.
                          </p>
                        ) : (
                          <Barra valor={(gananciaFirme(o) ?? 0) / p} className="mx-1 mt-3" />
                        )}
                        <p className="mt-1.5 px-1 text-[12px] text-ink-2">
                          {margen(o) !== undefined ? `Margen ${pct(margen(o)!)} · ` : ""}
                          {o.modoGanancia === "servicio"
                            ? "cobrada como servicio aparte"
                            : o.modoGanancia === "precio"
                              ? "dentro del precio"
                              : "falta elegir cómo se cobra"}
                          {o.costoEstimado ? " · con costos estimados" : ""} · el cliente nunca ve esta parte
                        </p>
                        <dl className="mt-3 grid gap-0 divide-y divide-mist rounded-[16px] bg-mist/50 px-3">
                          {[
                            ["Producto en fábrica", o.costos.producto],
                            ["Flete internacional", o.costos.flete],
                            ["Impuestos y agente aduanal", o.costos.aduana],
                            ["Entrega en México", o.costos.entrega],
                            ["Inspección de calidad", o.costos.inspeccion],
                            ...(o.costos.otros ? [["Comisiones y otros", o.costos.otros]] : []),
                          ]
                            .filter(([, v]) => n.fuente === "ejemplo" || (v as number) > 0)
                            .map(([k, v]) => (
                              <div key={k} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                                <dt className="text-ink-2">{k}</dt>
                                <dd className="tabular font-semibold">{pesos(v as number)}</dd>
                              </div>
                            ))}
                        </dl>
                      </>
                    ) : (
                      <Vacio>
                        {n.fuente === "real" && !p
                          ? "Se calcula cuando el cliente apruebe la cotización y anotes los costos."
                          : n.fuente === "real"
                            ? `El cliente aprobó ${pesos(p!)}. Faltan los costos: anótalos para ver tu ganancia.`
                            : "Todavía sin costo: falta elegir fábrica y cotizar."}
                      </Vacio>
                    )}
                  </Tarjeta>
                </Reveal>

                <Reveal delay={0.08}>
                  <Tarjeta
                    titulo="Cobros al cliente"
                    accion={
                      p ? (
                        <span className="text-[12.5px] font-medium text-ink-2">
                          {pesos(cobrado)} de {pesos(p)}
                        </span>
                      ) : undefined
                    }
                  >
                    {o.cobros.length ? (
                      <Lista>
                        {o.cobros.map((x, k) => {
                          const d = diasDesdeHoy(x.fecha);
                          const tono = x.estado === "cobrado" ? "progress" : d < 0 ? "action" : d === 0 ? "pending" : "muted";
                          return (
                            <Fila
                              key={`${x.concepto}-${k}`}
                              tono={tono}
                              titulo={x.concepto}
                              sub={
                                x.estado === "cobrado"
                                  ? `Cobrado ${fechaCorta(x.fecha)}`
                                  : d < 0
                                    ? `Vencido hace ${-d} días`
                                    : d === 0
                                      ? (x.cuando ?? "Vence hoy")
                                      : (x.cuando ?? `Vence ${fechaCorta(x.fecha)}`)
                              }
                              derecha={<span className="tabular text-[14.5px] font-semibold">{pesos(x.monto)}</span>}
                            />
                          );
                        })}
                      </Lista>
                    ) : (
                      <Vacio>Se cobra cuando el cliente apruebe la cotización.</Vacio>
                    )}
                  </Tarjeta>
                </Reveal>

                <Reveal delay={0.1}>
                  <Tarjeta titulo="Pagos a la fábrica" accion={prov ? <span className="text-[12.5px] font-medium text-ink-2">{prov.ciudad}</span> : undefined}>
                    {o.avisoFabrica && (
                      <p role="status" className="mb-2 rounded-[12px] bg-pending/12 px-3 py-2 text-[12.5px] leading-snug text-pending-ink">
                        {o.avisoFabrica}
                      </p>
                    )}
                    {o.pagosFabrica.length ? (
                      <Lista>
                        {o.pagosFabrica.map((x, k) => (
                          <Fila
                            key={`${x.concepto}-${k}`}
                            tono={x.estado === "pagado" ? "progress" : "review"}
                            titulo={x.concepto}
                            sub={x.estado === "pagado" ? `Pagado ${fechaCorta(x.fecha)}` : (x.cuando ?? `Toca ${cuando(x.fecha)}`)}
                            derecha={<span className="tabular text-[14.5px] font-semibold">{pesos(x.monto)}</span>}
                          />
                        ))}
                      </Lista>
                    ) : (
                      <Vacio>
                        {prov
                          ? "Se ordena a la fábrica cuando llegue el anticipo."
                          : o.comparando
                            ? `Compras compara ${o.comparando} fábricas.`
                            : "Primero hay que definir qué se busca."}
                      </Vacio>
                    )}
                  </Tarjeta>
                </Reveal>
              </>
            )}
          </div>

          {(o.calidad || o.envio || o.almacen) && (
            <Reveal delay={0.06} className="lg:col-span-12">
              <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-3">
                {o.calidad && (
                  <Tarjeta titulo="Calidad">
                    <div className="px-1">
                      <Pill
                        tono={
                          o.calidad.estado === "programada"
                            ? "pending"
                            : o.calidad.estado === "aprobada"
                              ? "progress"
                              : o.calidad.estado === "rechazada"
                                ? "action"
                                : "review"
                        }
                      >
                        {o.calidad.estado === "programada"
                          ? `Programada ${cuando(o.calidad.fecha)}`
                          : o.calidad.estado === "aprobada"
                            ? "Aprobada"
                            : o.calidad.estado === "rechazada"
                              ? "Rechazada"
                              : "Aprobada con notas"}
                      </Pill>
                      <p className="mt-2.5 text-[13.5px] leading-snug">{o.calidad.nota}</p>
                      <p className="mt-1 text-[12px] text-ink-2">{o.calidad.quien}</p>
                    </div>
                  </Tarjeta>
                )}
                {o.envio && (
                  <Tarjeta titulo="Envío">
                    <div className="px-1">
                      <p className="text-[13.5px] font-semibold">
                        {o.envio.modo} · {o.origen} → {o.envio.puerto}
                      </p>
                      <Barra valor={avanceEnvio(o)} className="mt-3" />
                      <p className="mt-1.5 flex justify-between text-[12px] text-ink-2">
                        <span>Salió {fechaCorta(o.envio.salida)}</span>
                        <span>{diasDesdeHoy(o.envio.llegada) > 0 ? `Llega ${fechaCorta(o.envio.llegada)}` : `Llegó ${fechaCorta(o.envio.llegada)}`}</span>
                      </p>
                      <p className="mt-2 text-[12px] text-ink-2">{o.envio.referencia}</p>
                      {o.aduana?.falta && (
                        <p className="mt-2 rounded-[12px] bg-pending/12 px-3 py-2 text-[12.5px] font-medium text-pending-ink">Falta: {o.aduana.falta}</p>
                      )}
                    </div>
                  </Tarjeta>
                )}
                {(o.almacen || o.entrega) && (
                  <Tarjeta titulo={o.entrega ? "Entrega" : "Almacén"}>
                    <div className="px-1 text-[13.5px]">
                      {o.almacen && (
                        <p>
                          <span className="font-semibold">{o.almacen.bodega}</span> · {o.almacen.bultos} · entró {fechaCorta(o.almacen.entrada)}
                        </p>
                      )}
                      {o.entrega && (
                        <p>
                          {o.etapa === "entregada" ? "Entregada" : "Entrega agendada"} {fechaCorta(o.entrega.fecha)}
                          {c.ciudad ? ` en ${c.ciudad}` : ""}
                          {o.entrega.recibio ? `. Recibió ${o.entrega.recibio}.` : "."}
                        </p>
                      )}
                    </div>
                  </Tarjeta>
                )}
              </div>
            </Reveal>
          )}

          <Reveal delay={0.06} className="lg:col-span-7">
            <Tarjeta titulo="Bitácora">
              <ol className="grid grid-cols-[minmax(0,1fr)] gap-3 px-1">
                {[...o.eventos].reverse().map((e, i) => (
                  <li key={i} className="flex gap-3 text-[13.5px]">
                    <span className="w-[54px] shrink-0 pt-px text-[12px] font-medium text-ink-2">{fechaCorta(e.fecha)}</span>
                    <span className="min-w-0">
                      {e.texto} <span className="text-ink-2">· {e.quien}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </Tarjeta>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-5">
            <Tarjeta titulo="Datos">
              <dl className="grid grid-cols-2 gap-4 px-1">
                <Dato k="Cliente" v={c.contacto ? `${c.nombre} (${c.contacto})` : c.nombre} />
                <Dato k="Asesor" v={o.asesor} />
                <Dato k="Fábrica" v={prov ? `${prov.nombre}, ${prov.ciudad}` : "Por elegir"} />
                <Dato k="Entrega en" v={o.destino} />
              </dl>
            </Tarjeta>
          </Reveal>
        </div>
        <NotaFuente n={n} />
      </Cuerpo>
    </>
  );
}
