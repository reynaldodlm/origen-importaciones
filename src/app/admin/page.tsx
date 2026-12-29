import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { loadQueue } from "@/lib/admin-data";
import { BUCKETS, tocaAlEquipo } from "@/lib/colas";
import { Reveal } from "@/components/reveal";
import { Cuerpo } from "@/components/page-header";
import { Barra, Encabezado, EtapaPill, Fila, Kpi, Lista, NotaFuente, Pill, Tarjeta, Vacio, VerTodo } from "@/components/negocio/piezas";
import { cx } from "@/components/ui";
import {
  avanceEnvio,
  cuando,
  deudores,
  fechaCorta,
  margen,
  pct,
  pendientesHoy,
  pesos,
  pesosCorto,
  porEtapa,
  precio,
  proximos,
  resumen,
  gananciaFirme,
} from "@/lib/negocio-ejemplo";
import { negocio } from "@/lib/negocio-real";

const toneBg = { action: "bg-action", review: "bg-review", pending: "bg-pending", progress: "bg-progress" } as const;

export default async function Mando() {
  const n = await negocio();
  const s = await requireStaff();
  const first = (s.profile?.full_name ?? "").split(" ")[0];
  const fecha = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Mexico_City" }).format(new Date());

  const ops = n.ops;
  const r = resumen(ops);
  const hoy = pendientesHoy(ops);
  const atrasadas = hoy.filter((p) => p.dias < 0).length;
  const luego = proximos(ops).slice(0, 3);
  const quien = deudores(ops, n.cliente);
  const etapas = porEtapa(ops);
  // Primero las firmes de mayor a menor; las que tienen costos incompletos van al final, sin monto.
  const ganancias = ops
    .filter((o) => precio(o) && o.etapa !== "cotizacion")
    .sort((a, b) => (gananciaFirme(b) ?? Number.NEGATIVE_INFINITY) - (gananciaFirme(a) ?? Number.NEGATIVE_INFINITY) || a.codigo.localeCompare(b.codigo));
  const maxG = Math.max(1, ...ganancias.map((o) => gananciaFirme(o) ?? 0));

  // Solicitudes que de verdad entran por la portada (base de datos).
  const reales = (await loadQueue(s.supabase)).filter((x) => x.status !== "cancelada");
  const colas = BUCKETS.map((b) => ({ ...b, n: reales.filter(b.test).length }));
  // Las solicitudes de clientes que esperan al equipo van primero en «Hoy toca»: son gente real esperando respuesta.
  const porAtender = reales.filter(tocaAlEquipo).slice(0, 5);
  const totalHoy = hoy.length + reales.filter(tocaAlEquipo).length;

  return (
    <>
      <Encabezado
        label={`${fecha[0].toUpperCase()}${fecha.slice(1)}${first ? ` · Hola, ${first}` : ""}`}
        titulo={totalHoy ? `${totalHoy} ${totalHoy === 1 ? "cosa" : "cosas"} por mover hoy` : "Todo al día"}
        acento={atrasadas ? `${atrasadas} ${atrasadas === 1 ? "ya atrasada" : "ya atrasadas"}` : undefined}
        negocio={n}
      />
      <Cuerpo error={n.error}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-12">
          <Reveal className="lg:col-span-12">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Kpi
                href="/admin/dinero#te-deben"
                k="Te deben hoy"
                tono="action"
                v={pesosCorto(r.teDeben)}
                sub={`${quien.length} ${quien.length === 1 ? "cliente" : "clientes"} · ${pesosCorto(r.vencido)} vencido`}
              />
              <Kpi
                href="/admin/dinero#ganancia"
                k="Ganancia aprobada"
                tono="progress"
                v={pesosCorto(r.ganancia)}
                sub={
                  r.sinCostos
                    ? `Sin contar ${r.sinCostos} ${r.sinCostos === 1 ? "operación" : "operaciones"} con costos incompletos`
                    : `Margen ${pct(r.margen)} sobre ${pesosCorto(r.ventas)} vendidos`
                }
              />
              <Kpi href="/admin/envios" k="En camino" tono="pending" v={r.enCamino.length} sub={`${r.porSalir.length} más por salir de fábrica`} />
              <Kpi
                href="/admin/dinero#fabricas"
                k="Debes a fábricas"
                tono="review"
                v={pesosCorto(r.debesFabricas)}
                sub={r.debesFabricas ? "Lo que falta pagar a las fábricas" : "Nada pendiente con fábricas"}
              />
            </div>
          </Reveal>

          <Reveal delay={0.05} className="lg:col-span-7">
            <Tarjeta titulo="Hoy toca" accion={<VerTodo href="/admin/operaciones">Operaciones</VerTodo>}>
              {porAtender.length > 0 && (
                <div className="mb-2">
                  <p className="px-2 pb-1 text-[12px] font-semibold text-ink-2">Solicitudes de clientes</p>
                  <Lista>
                    {porAtender.map((r) => (
                      <Fila
                        key={r.id}
                        href={`/admin/solicitudes/${r.id}`}
                        tono={r.status === "enviada" ? "action" : "review"}
                        titulo={r.status === "enviada" ? `Tomar la solicitud nueva: ${r.title}` : `Resolver lo que contestó el cliente: ${r.title}`}
                        sub={`${r.code} · ${r.organizations?.name ?? "Cliente"}`}
                        derecha={<Pill tono={r.status === "enviada" ? "action" : "muted"}>{r.status === "enviada" ? "Nueva" : "Por resolver"}</Pill>}
                      />
                    ))}
                  </Lista>
                  {n.fuente === "ejemplo" && hoy.length > 0 && <p className="px-2 pb-1 pt-2 text-[12px] font-semibold text-ink-2">Del negocio de ejemplo</p>}
                </div>
              )}
              {hoy.length === 0 && porAtender.length === 0 && (
                <Vacio>Nada vence hoy. {luego.length ? "Abajo está lo que sigue." : "Lo que anotes en «Lo que sigue» de cada operación aparece aquí."}</Vacio>
              )}
              <Lista>
                {hoy.map((p) => (
                  <Fila
                    key={p.op.codigo}
                    href={`/admin/operaciones/${p.op.codigo}`}
                    tono={p.dias < 0 ? "action" : "pending"}
                    titulo={p.texto}
                    sub={`${p.op.codigo} · ${p.op.producto} · ${n.cliente(p.op.clienteId).nombre}`}
                    derecha={<Pill tono={p.dias < 0 ? "action" : "muted"}>{p.dias < 0 ? `${-p.dias} días tarde` : p.quien}</Pill>}
                  />
                ))}
              </Lista>
              {luego.length > 0 && (
                <div className="mt-3 rounded-[18px] bg-mist/60 p-2 sm:p-3">
                  <p className="px-2 pt-1 text-[12px] font-semibold text-ink-2">Después</p>
                  <Lista>
                    {luego.map((p) => (
                      <Fila
                        key={p.op.codigo}
                        href={`/admin/operaciones/${p.op.codigo}`}
                        tono="muted"
                        titulo={p.texto}
                        sub={`${p.op.codigo} · ${cuando(p.fecha)} · ${p.quien}`}
                      />
                    ))}
                  </Lista>
                </div>
              )}
            </Tarjeta>
          </Reveal>

          <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-3 lg:col-span-5">
            <Reveal delay={0.08}>
              <Tarjeta titulo="Quién te debe" accion={<VerTodo href="/admin/dinero#te-deben" />}>
                {quien.length === 0 && <Vacio>Nadie te debe hoy.</Vacio>}
                <Lista>
                  {quien.map((d) => (
                    <Fila
                      key={d.cliente.id}
                      href={`/admin/operaciones/${d.ops[0]}`}
                      tono={d.peor < 0 ? "action" : "pending"}
                      titulo={d.cliente.nombre}
                      sub={d.peor < 0 ? `Vencido hace ${-d.peor} días · ${d.ops.join(", ")}` : `Vence hoy · ${d.ops.join(", ")}`}
                      derecha={<span className="tabular text-[15px] font-semibold">{pesos(d.monto)}</span>}
                    />
                  ))}
                </Lista>
              </Tarjeta>
            </Reveal>

            <Reveal delay={0.1}>
              <Tarjeta titulo="Viene en camino" accion={<VerTodo href="/admin/envios" />}>
                <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
                  {r.enCamino.length === 0 && <Vacio>Nada viene en camino ahora. Aquí aparece cuando anotes la salida de un envío.</Vacio>}
                  {r.enCamino.map((o) => (
                    <Link key={o.codigo} href={`/admin/operaciones/${o.codigo}`} className="group rounded-[16px] px-2 py-3 transition-colors hover:bg-mist/60">
                      <span className="flex items-center justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate text-[14.5px] font-semibold">{o.producto}</span>
                          <span className="block text-[12.5px] text-ink-2">
                            {o.codigo} · {o.origen} → {o.envio?.puerto}
                          </span>
                        </span>
                        <EtapaPill etapa={o.etapa} />
                      </span>
                      <span className="mt-2.5 flex items-center gap-3">
                        <Barra valor={avanceEnvio(o)} tono={o.etapa === "aduana" ? "pending" : "progress"} className="flex-1" />
                        <span className="shrink-0 text-[12px] font-medium text-ink-2">
                          {o.etapa === "aduana" && o.aduana
                            ? `Aduana desde ${fechaCorta(o.aduana.desde)}`
                            : o.envio
                              ? `Llega ${fechaCorta(o.envio.llegada)}`
                              : ""}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              </Tarjeta>
            </Reveal>
          </div>

          <Reveal delay={0.06} className="lg:col-span-12">
            <Tarjeta titulo="De la solicitud a la entrega" accion={<VerTodo href="/admin/operaciones" />}>
              <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
                <ol className="flex min-w-max gap-2 pb-1 lg:grid lg:min-w-0 lg:grid-cols-10">
                  {etapas.map((e, i) => (
                    <li key={e.id}>
                      <Link
                        href={`/admin/operaciones?etapa=${e.id}`}
                        className={cx(
                          "flex h-full w-[104px] flex-col rounded-[18px] p-3 transition-colors lg:w-auto",
                          e.ops.length ? "bg-mist/70 hover:bg-mist" : "bg-mist/30 text-ink-2/60",
                        )}
                      >
                        <span className="text-[11px] font-semibold text-ink-2">Paso {i + 1}</span>
                        <span className={cx("cond mt-1 text-[28px] leading-none", e.ops.length ? "text-ink" : "text-ink/20")}>{e.ops.length}</span>
                        <span className="mt-1.5 text-[12px] font-semibold leading-tight">{e.corto}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </Tarjeta>
          </Reveal>

          <Reveal delay={0.06} className="lg:col-span-7">
            <Tarjeta titulo="Cuánto ganas en cada operación" accion={<VerTodo href="/admin/dinero#ganancia" />}>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
                {ganancias.map((o) => (
                  <Link
                    key={o.codigo}
                    href={`/admin/operaciones/${o.codigo}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-[14px] px-2 py-2.5 transition-colors hover:bg-mist/60"
                  >
                    <span className="truncate text-[14px] font-semibold">
                      {o.producto} <span className="font-normal text-ink-2">· {n.cliente(o.clienteId).nombre}</span>
                    </span>
                    {gananciaFirme(o) !== undefined ? (
                      <span className="tabular text-right text-[14px] font-semibold">
                        {pesos(gananciaFirme(o)!)} <span className="text-[12px] font-medium text-ink-2">{pct(margen(o) ?? 0)}</span>
                      </span>
                    ) : (
                      <span className="text-right text-[12.5px] font-semibold text-pending-ink">{o.faltaCosto ?? "Faltan costos"}</span>
                    )}
                    <Barra valor={(gananciaFirme(o) ?? 0) / maxG} tono={o.etapa === "entregada" ? "muted" : "progress"} className="col-span-2" />
                  </Link>
                ))}
              </div>
              <p className="mt-3 px-2 text-[12px] leading-snug text-ink-2">
                {n.fuente === "ejemplo" ? "Márgenes de ejemplo. " : ""}Tú decides si la ganancia va dentro del precio o como servicio aparte.
              </p>
            </Tarjeta>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-5">
            <Tarjeta titulo="Solicitudes que llegan" accion={<VerTodo href="/admin/solicitudes">Abrir</VerTodo>}>
              <p className="px-1 text-[12.5px] leading-snug text-ink-2">
                Lo que mandan los clientes desde la portada. Esta parte ya funciona con la base de datos.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {colas.map((c) => (
                  <Link key={c.id} href={`/admin/solicitudes?cola=${c.id}`} className="rounded-[16px] bg-mist/60 p-3 transition-colors hover:bg-mist">
                    <span className="flex items-center gap-1.5 text-[12px] font-medium text-ink-2">
                      <span className={cx("size-2 shrink-0 rounded-full", toneBg[c.tone])} />
                      <span className="truncate">{c.label}</span>
                    </span>
                    <span className={cx("cond mt-1.5 block text-[28px] leading-none", c.n ? "text-ink" : "text-ink/25")}>{c.n}</span>
                  </Link>
                ))}
              </div>
            </Tarjeta>
          </Reveal>
        </div>
        <NotaFuente n={n}>
          Lo marcado como negocio de ejemplo usa clientes, fábricas, montos y márgenes inventados para enseñar cómo se lleva el negocio completo. «Solicitudes
          que llegan» sí sale de la base de datos.
        </NotaFuente>
      </Cuerpo>
    </>
  );
}
