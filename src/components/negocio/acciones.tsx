"use client";

import { useActionState, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { cx } from "@/components/ui";
import type { Detalle } from "@/lib/negocio-real";
import {
  anotarCosto,
  anularCosto,
  cerrarCalidad,
  estadoCompra,
  guardarAlmacen,
  guardarEnvio,
  marcarPagado,
  modoGanancia,
  ordenCompra,
  pagoFabrica,
  pasoHecho,
  programarCalidad,
  siguientePaso,
  type Resultado,
} from "@/app/admin/operacion-actions";

type Accion = (prev: Resultado, fd: FormData) => Promise<Resultado>;
type Persona = { id: string; nombre: string; roles: string[] };

const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-MX")}`;
const corta = (iso: string) => new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

/* ---------- Piezas de formulario: grandes, para el pulgar ---------- */

const caja =
  "mt-1.5 h-[50px] w-full min-w-0 rounded-[14px] bg-[#ECE8DA] px-4 text-[16px] outline-none transition focus:bg-white focus:shadow-[inset_0_0_0_2px_var(--color-action)]";

export function Campo({ label, hint, className, ...rest }: { label: string; hint?: string; className?: string } & React.ComponentProps<"input">) {
  return (
    <label className={cx("block min-w-0", className)}>
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <input {...rest} className={caja} />
      {hint && <span className="mt-1 block text-[12px] leading-snug text-ink-2">{hint}</span>}
    </label>
  );
}

export function Opciones({
  label,
  opciones,
  className,
  ...rest
}: { label: string; opciones: [string, string][]; className?: string } & React.ComponentProps<"select">) {
  return (
    <label className={cx("block min-w-0", className)}>
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <select {...rest} className={cx(caja, "appearance-none pr-10")}>
        {opciones.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Opciones en botones grandes: se elige con un toque. */
function Elegir({ name, opciones, defaultValue }: { name: string; opciones: [string, string, string?][]; defaultValue?: string }) {
  const [v, setV] = useState(defaultValue ?? opciones[0][0]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
      <input type="hidden" name={name} value={v} />
      {opciones.map(([val, t, sub]) => (
        <button
          key={val}
          type="button"
          onClick={() => setV(val)}
          aria-pressed={v === val}
          className={cx("rounded-[14px] px-4 py-3 text-left transition", v === val ? "bg-ink text-white" : "bg-[#ECE8DA] text-ink hover:bg-[#E3DECC]")}
        >
          <span className="block text-[14.5px] font-semibold">{t}</span>
          {sub && <span className={cx("mt-0.5 block text-[12.5px] leading-snug", v === val ? "text-white/75" : "text-ink-2")}>{sub}</span>}
        </button>
      ))}
    </div>
  );
}

function Casilla({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-[44px] items-center gap-3 text-[14px]">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5 accent-[var(--color-action)]" />
      {label}
    </label>
  );
}

/** Cuánto y en qué moneda. El tipo de cambio solo se pide si no es en pesos. */
function Dinero({ label = "Cuánto", moneda = "MXN", tc }: { label?: string; moneda?: string; tc?: number }) {
  const [m, setM] = useState(moneda);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_112px] gap-2">
      <Campo label={label} name="monto" inputMode="decimal" placeholder="0.00" required />
      <Opciones
        label="Moneda"
        name="moneda"
        value={m}
        onChange={(e) => setM(e.target.value)}
        opciones={[
          ["MXN", "Pesos"],
          ["USD", "Dólares"],
          ["CNY", "Yuanes"],
          ["TRY", "Liras"],
        ]}
      />
      {m !== "MXN" && (
        <Campo
          className="col-span-2"
          label="Tipo de cambio que pagaste"
          name="tc"
          inputMode="decimal"
          defaultValue={tc ? String(tc) : undefined}
          placeholder="Pesos por cada unidad"
          hint="El que te dio tu banco ese día. Con él se calcula el monto en pesos."
          required
        />
      )}
    </div>
  );
}

/** Un formulario corto: explica qué guarda, pide poco y dice si quedó. */
export function Forma({
  action,
  children,
  boton = "Guardar",
  explica,
  oculto,
}: {
  action: Accion;
  children?: ReactNode;
  boton?: string;
  explica?: ReactNode;
  oculto?: Record<string, string | null | undefined>;
}) {
  const [r, enviar, enviando] = useActionState<Resultado, FormData>(action, null);
  return (
    <form action={enviar} className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {explica && <p className="text-[13.5px] leading-snug text-ink-2">{explica}</p>}
      {Object.entries(oculto ?? {}).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enviando}
          className="inline-flex h-12 items-center justify-center rounded-[16px] bg-action px-6 text-[14.5px] font-semibold text-white transition active:scale-[0.97] disabled:opacity-50"
        >
          {enviando ? "Guardando…" : boton}
        </button>
        {r && (
          <span role="status" className={cx("text-[13.5px] font-medium", r.ok ? "text-progress-ink" : "text-action")}>
            {r.ok ? r.msg : r.error}
          </span>
        )}
      </div>
    </form>
  );
}

/* ---------- La lista de cosas que se anotan ---------- */

const CONCEPTOS: [string, string][] = [
  ["producto", "Producto en fábrica"],
  ["flete", "Flete internacional"],
  ["impuestos", "Impuestos de importación"],
  ["agente_aduanal", "Agente aduanal"],
  ["entrega", "Entrega en México"],
  ["inspeccion", "Inspección de calidad"],
  ["almacen", "Almacén"],
  ["comision", "Comisión"],
  ["otro", "Otro"],
];
const conceptoTexto = (c: string) => CONCEPTOS.find(([v]) => v === c)?.[1] ?? c;

const PAPELES: [string, string][] = [
  ["direccion", "Dirección"],
  ["asesor", "Asesor"],
  ["compras", "Compras"],
  ["logistica", "Logística"],
  ["almacen", "Almacén"],
  ["finanzas", "Finanzas"],
];

const algun = (roles: string[], ...r: string[]) => roles.some((x) => r.includes(x));

export function Acciones({
  req,
  roles,
  d,
  hoy,
  proveedores,
  especialistas,
  equipo,
  sugerida,
}: {
  req: string;
  roles: string[];
  d: Detalle;
  hoy: string;
  proveedores: { id: string; nombre: string; ciudad: string }[];
  especialistas: { id: string; nombre: string; papel: string }[];
  equipo: Persona[];
  /** Lo que conviene anotar ahora, según en qué va la operación. */
  sugerida?: string;
}) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const dinero = d.sees_money;
  const po = d.purchase_order;
  const sh = d.shipment;
  const wh = d.warehouse;
  const revAbierta = d.inspections.find((i) => i.result === "programada");
  const pasoAbierto = d.next_steps.find((n) => !n.done_at);
  const costos = (d.costs ?? []).filter((c) => !c.voided_at);
  const cancelada = d.purchase_order?.status === "cancelada";
  // Con la orden cancelada, lo pendiente no se paga ni cuenta como deuda.
  const porPagar = cancelada ? [] : (d.supplier_payments ?? []).filter((p) => !p.voided_at && !p.paid_on);
  const finanzas = algun(roles, "direccion", "finanzas");
  const sinEspecialista: [string, string] = ["", "Sin asignar"];
  const de = (tipo: string) => [sinEspecialista, ...especialistas.filter((e) => e.papel === tipo).map((e) => [e.id, e.nombre] as [string, string])];

  // Envío y aduana se guardan juntos: cada formulario manda lo que no muestra tal como está.
  const envioActual = {
    req,
    modo: sh?.mode ?? "maritimo",
    referencia: sh?.reference,
    origen: sh?.origin_place,
    puerto: sh?.dest_port,
    salio: sh?.departed_on,
    llega: sh?.eta,
    llego: sh?.arrived_on,
    flete: sh?.forwarder_id,
    agente: sh?.customs_agent_id,
    falta: sh?.customs_missing,
    liberado: sh?.released_on,
  };
  const sin = <T extends Record<string, unknown>>(o: T, ...k: (keyof T)[]) =>
    Object.fromEntries(Object.entries(o).filter(([x]) => !k.includes(x as keyof T))) as Record<string, string | null | undefined>;
  const almacenActual = {
    req,
    bodega: wh?.warehouse,
    entro: wh?.received_on,
    bultos: wh?.packages != null ? String(wh.packages) : null,
    nota: wh?.note,
    entrega: wh?.delivery_on,
    entregado: wh?.delivered_on,
    recibio: wh?.received_by_name,
  };

  const items: { id: string; titulo: string; sub: string; hecho?: string; cuerpo: ReactNode; ver: boolean }[] = [
    {
      id: "siguiente",
      titulo: "Lo que sigue",
      sub: "Qué toca, quién y para cuándo. Sale en Hoy.",
      hecho: pasoAbierto ? `${pasoAbierto.what} · ${corta(pasoAbierto.due_on)}` : undefined,
      ver: true,
      cuerpo: (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          {pasoAbierto && (
            <Forma
              action={pasoHecho}
              oculto={{ paso: pasoAbierto.id }}
              boton="Ya quedó"
              explica={<>Ahora: «{pasoAbierto.what}». Márcalo cuando esté hecho.</>}
            />
          )}
          <Forma action={siguientePaso} oculto={{ req }} explica={pasoAbierto ? "O cámbialo por otro paso:" : "Escribe el siguiente paso."}>
            <Campo label="Qué toca" name="que" placeholder="Pedir fotos de la producción" required minLength={3} maxLength={160} />
            <div className="grid grid-cols-2 gap-2">
              <Opciones label="Quién" name="papel" opciones={PAPELES} defaultValue={roles.find((r) => PAPELES.some(([v]) => v === r)) ?? "direccion"} />
              <Campo label="Para cuándo" name="fecha" type="date" defaultValue={hoy} required />
            </div>
            {equipo.length > 0 && (
              <Opciones
                label="Persona (opcional)"
                name="persona"
                opciones={[["", "Cualquiera de ese papel"], ...equipo.map((p) => [p.id, p.nombre] as [string, string])]}
              />
            )}
          </Forma>
        </div>
      ),
    },
    {
      id: "costo",
      titulo: "Costo",
      sub: "Lo que te cuesta: producto, flete, impuestos… El cliente no lo ve.",
      hecho: costos.length ? `${costos.length} anotados · ${pesos(costos.reduce((a, c) => a + Number(c.amount_mxn), 0))}` : undefined,
      ver: dinero && algun(roles, "direccion", "finanzas", "compras", "asesor", "sourcing"),
      cuerpo: (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <Forma action={anotarCosto} oculto={{ req }} boton="Anotar costo">
            <Opciones label="De qué es" name="concepto" opciones={CONCEPTOS} />
            <Dinero />
            <Campo label="Nota (opcional)" name="detalle" maxLength={200} placeholder="Factura 118 del flete" />
            <Casilla name="estimado" label="Todavía es un estimado" />
          </Forma>
          {costos.length > 0 && (
            <div>
              <p className="text-[12.5px] font-medium text-ink-2">¿Anotaste uno mal? Se anula y queda en la bitácora.</p>
              <ul className="mt-2 grid gap-2">
                {costos.map((c) => (
                  <li key={c.id} className="rounded-[14px] bg-mist/60 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-3 text-[13.5px]">
                      <span className="min-w-0">
                        {conceptoTexto(c.concept)}
                        {c.estimated ? " · estimado" : ""}
                      </span>
                      <span className="tabular font-semibold">{pesos(Number(c.amount_mxn))}</span>
                    </div>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-[12.5px] font-medium text-action">Anular</summary>
                      <div className="mt-2">
                        <Forma action={anularCosto} oculto={{ costo: c.id }} boton="Anular este costo">
                          <Campo label="Por qué" name="motivo" defaultValue="Anotado por error" maxLength={200} />
                        </Forma>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ),
    },
    {
      id: "ganancia",
      titulo: "Tu ganancia",
      sub: "Dentro del precio o como servicio aparte. Tú eliges en cada operación.",
      hecho: d.terms?.profit_mode ? (d.terms.profit_mode === "servicio_aparte" ? "Servicio aparte" : "Dentro del precio") : undefined,
      ver: dinero && algun(roles, "direccion", "finanzas", "asesor"),
      cuerpo: (
        <Forma action={modoGanancia} oculto={{ req }} explica="La ganancia es el precio que aprobó el cliente menos tus costos. El cliente nunca la ve.">
          <Elegir
            name="modo"
            defaultValue={d.terms?.profit_mode ?? undefined}
            opciones={[
              ["dentro_del_precio", "Dentro del precio", "Un solo precio por el producto puesto en México."],
              ["servicio_aparte", "Servicio aparte", "El producto a costo y tu servicio como renglón propio."],
            ]}
          />
        </Forma>
      ),
    },
    {
      id: "orden",
      titulo: "Orden a la fábrica",
      sub: "A qué fábrica le compraste, cuánto y cuándo queda lista.",
      hecho: po ? `${po.supplier.name} · ${pesos(Number(po.amount_mxn))}` : undefined,
      ver: dinero && algun(roles, "direccion", "compras"),
      cuerpo: (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          {proveedores.length === 0 ? (
            <p className="text-[13.5px] leading-snug text-ink-2">
              Primero agrega la fábrica en{" "}
              <Link href="/admin/proveedores" className="font-semibold text-action">
                Proveedores
              </Link>
              .
            </p>
          ) : (
            <Forma
              action={ordenCompra}
              oculto={{ req }}
              explica={po ? "Puedes corregirla mientras no se haya pagado nada a la fábrica." : "Se puede ordenar cuando el cliente ya aprobó la cotización."}
            >
              <Opciones
                label="Fábrica"
                name="fabrica"
                defaultValue={po?.supplier_id}
                opciones={proveedores.map((p) => [p.id, `${p.nombre}${p.ciudad ? `, ${p.ciudad}` : ""}`])}
              />
              <Dinero label="Monto de la orden" moneda={po?.currency} tc={po?.fx_rate} />
              <div className="grid grid-cols-2 gap-2">
                <Campo label="Ordenada el" name="colocada" type="date" defaultValue={po?.placed_on ?? hoy} max={hoy} required />
                <Campo label="Lista para" name="lista" type="date" defaultValue={po?.ready_on ?? undefined} />
              </div>
            </Forma>
          )}
          {po && (
            <Forma action={estadoCompra} oculto={{ req, lista: po.ready_on }} explica="¿Cómo va en la fábrica?" boton="Guardar estado">
              <Elegir
                name="estado"
                defaultValue={po.status}
                opciones={[
                  ["en_produccion", "En producción"],
                  ["lista", "Lista"],
                  ["colocada", "Ordenada"],
                  ["cancelada", "Cancelada"],
                ]}
              />
            </Forma>
          )}
        </div>
      ),
    },
    {
      id: "pago",
      titulo: "Pago a la fábrica",
      sub: "Programa cada pago y márcalo cuando salga el dinero.",
      hecho: porPagar.length ? `${porPagar.length} por pagar · ${pesos(porPagar.reduce((a, p) => a + Number(p.amount_mxn), 0))}` : undefined,
      ver: dinero && algun(roles, "direccion", "compras", "finanzas"),
      cuerpo: (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          {!po ? (
            <p className="text-[13.5px] leading-snug text-ink-2">Primero guarda la orden a la fábrica.</p>
          ) : cancelada ? (
            <p className="text-[13.5px] leading-snug text-ink-2">
              La orden está cancelada. Si se reactiva, cámbiale el estado en «Orden a la fábrica» y aquí vuelven sus pagos.
            </p>
          ) : (
            <Forma action={pagoFabrica} oculto={{ req }} boton="Programar pago" explica="Aquí no se mueve dinero: solo se anota lo que toca pagar.">
              <Campo label="Qué pago es" name="concepto" placeholder="Anticipo 30%" required minLength={2} maxLength={80} />
              <Dinero moneda={po.currency} tc={po.fx_rate} />
              <Campo label="Para cuándo (opcional)" name="fecha" type="date" />
              <Casilla name="despues_calidad" label="Se paga hasta que pase la revisión de calidad" />
            </Forma>
          )}
          {porPagar.length > 0 &&
            (finanzas ? (
              <div className="grid gap-3">
                {porPagar.map((p) => (
                  <div key={p.id} className="rounded-[16px] bg-mist/60 p-3">
                    <p className="flex justify-between gap-3 text-[14px] font-semibold">
                      <span className="min-w-0">{p.label}</span>
                      <span className="tabular">{pesos(Number(p.amount_mxn))}</span>
                    </p>
                    <p className="text-[12.5px] text-ink-2">{p.after_quality ? "Después de calidad" : p.due_on ? `Toca el ${corta(p.due_on)}` : "Sin fecha"}</p>
                    <div className="mt-2">
                      <Forma action={marcarPagado} oculto={{ pago: p.id }} boton="Marcar pagado">
                        <div className="grid grid-cols-2 gap-2">
                          <Campo label="Pagado el" name="fecha" type="date" defaultValue={hoy} max={hoy} required />
                          <Campo label="Referencia" name="referencia" placeholder="Folio del banco" maxLength={120} />
                        </div>
                      </Forma>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12.5px] text-ink-2">Finanzas o Dirección los marcan pagados.</p>
            ))}
        </div>
      ),
    },
    {
      id: "calidad",
      titulo: "Calidad",
      sub: "Programa la revisión antes de embarcar y anota el resultado.",
      hecho: d.inspections[0]
        ? d.inspections[0].result === "programada"
          ? `Programada ${corta(d.inspections[0].scheduled_on)}`
          : { aprobada: "Aprobada", con_notas: "Aprobada con notas", rechazada: "Rechazada" }[d.inspections[0].result]
        : undefined,
      ver: algun(roles, "direccion", "compras", "logistica"),
      cuerpo: revAbierta ? (
        <Forma
          action={cerrarCalidad}
          oculto={{ revision: revAbierta.id }}
          boton="Guardar resultado"
          explica={`Revisión del ${corta(revAbierta.scheduled_on)}${revAbierta.specialist ? ` con ${revAbierta.specialist}` : ""}.`}
        >
          <Elegir
            name="resultado"
            opciones={[
              ["aprobada", "Aprobada", "Puede embarcar."],
              ["con_notas", "Con notas", "Embarca, con detalles anotados."],
              ["rechazada", "Rechazada", "No embarca hasta corregir."],
            ]}
          />
          <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
            <Campo label="Revisado el" name="fecha" type="date" defaultValue={hoy} max={hoy} required />
            <Campo label="Nota (opcional)" name="nota" maxLength={1000} placeholder="Qué se encontró" />
          </div>
        </Forma>
      ) : (
        <Forma action={programarCalidad} oculto={{ req }} boton="Programar revisión">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
            <Campo label="Día de la revisión" name="fecha" type="date" defaultValue={hoy} required />
            <Opciones label="Quién revisa" name="especialista" opciones={de("Inspección de calidad")} />
          </div>
        </Forma>
      ),
    },
    {
      id: "envio",
      titulo: "Envío",
      sub: "Cómo viaja, cuándo salió y cuándo llega.",
      hecho: sh
        ? `${{ maritimo: "Marítimo", aereo: "Aéreo", terrestre: "Terrestre" }[sh.mode]}${sh.departed_on ? ` · salió ${corta(sh.departed_on)}` : ""}`
        : undefined,
      ver: algun(roles, "direccion", "logistica", "compras"),
      cuerpo: (
        <Forma action={guardarEnvio} oculto={sin(envioActual, "modo", "referencia", "salio", "llega", "flete", "puerto")}>
          <Elegir
            name="modo"
            defaultValue={envioActual.modo}
            opciones={[
              ["maritimo", "Marítimo"],
              ["aereo", "Aéreo"],
            ]}
          />
          <div className="grid grid-cols-2 gap-2">
            <Campo label="Salió el" name="salio" type="date" defaultValue={sh?.departed_on ?? undefined} max={hoy} />
            <Campo label="Llega aprox." name="llega" type="date" defaultValue={sh?.eta ?? undefined} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Campo label="Puerto en México" name="puerto" defaultValue={sh?.dest_port ?? undefined} placeholder="Manzanillo" maxLength={80} />
            <Campo label="Guía o contenedor" name="referencia" defaultValue={sh?.reference ?? undefined} maxLength={120} />
          </div>
          {de("Flete").length > 1 && <Opciones label="Quién lo mueve" name="flete" defaultValue={sh?.forwarder_id ?? ""} opciones={de("Flete")} />}
        </Forma>
      ),
    },
    {
      id: "aduana",
      titulo: "Aduana",
      sub: "Cuándo llegó, qué falta y cuándo la liberaron.",
      hecho: sh?.released_on ? `Liberada ${corta(sh.released_on)}` : sh?.arrived_on ? `En aduana desde ${corta(sh.arrived_on)}` : undefined,
      ver: Boolean(sh) && algun(roles, "direccion", "logistica", "compras"),
      cuerpo: (
        <Forma action={guardarEnvio} oculto={sin(envioActual, "llego", "liberado", "falta", "agente")}>
          <div className="grid grid-cols-2 gap-2">
            <Campo label="Llegó el" name="llego" type="date" defaultValue={sh?.arrived_on ?? undefined} max={hoy} />
            <Campo label="Liberada el" name="liberado" type="date" defaultValue={sh?.released_on ?? undefined} max={hoy} />
          </div>
          <Campo label="Qué falta (opcional)" name="falta" defaultValue={sh?.customs_missing ?? undefined} maxLength={300} placeholder="Carta de origen" />
          <Opciones label="Agente aduanal" name="agente" defaultValue={sh?.customs_agent_id ?? ""} opciones={de("Agente aduanal")} />
        </Forma>
      ),
    },
    {
      id: "almacen",
      titulo: "Almacén",
      sub: "En qué bodega entró, cuándo y cuántos bultos.",
      hecho: wh?.received_on ? `${wh.warehouse} · entró ${corta(wh.received_on)}` : undefined,
      ver: algun(roles, "direccion", "almacen", "logistica"),
      cuerpo: (
        <Forma action={guardarAlmacen} oculto={sin(almacenActual, "bodega", "entro", "bultos")}>
          <Campo label="Bodega" name="bodega" defaultValue={wh?.warehouse} placeholder="Bodega Guadalajara" required minLength={2} maxLength={120} />
          <div className="grid grid-cols-2 gap-2">
            <Campo label="Entró el" name="entro" type="date" defaultValue={wh?.received_on ?? undefined} max={hoy} />
            <Campo label="Bultos" name="bultos" inputMode="numeric" defaultValue={wh?.packages != null ? String(wh.packages) : undefined} />
          </div>
        </Forma>
      ),
    },
    {
      id: "entrega",
      titulo: "Entrega",
      sub: "Agenda la entrega y anota quién recibió.",
      hecho: wh?.delivered_on ? `Entregada ${corta(wh.delivered_on)}` : wh?.delivery_on ? `Agendada ${corta(wh.delivery_on)}` : undefined,
      ver: Boolean(wh) && algun(roles, "direccion", "almacen", "logistica"),
      cuerpo: (
        <Forma action={guardarAlmacen} oculto={sin(almacenActual, "entrega", "entregado", "recibio")}>
          <div className="grid grid-cols-2 gap-2">
            <Campo label="Entrega agendada" name="entrega" type="date" defaultValue={wh?.delivery_on ?? undefined} />
            <Campo label="Entregada el" name="entregado" type="date" defaultValue={wh?.delivered_on ?? undefined} max={hoy} />
          </div>
          <Campo label="Quién recibió" name="recibio" defaultValue={wh?.received_by_name ?? undefined} maxLength={120} hint="Se pide cuando ya se entregó." />
        </Forma>
      ),
    },
  ];
  const visibles = items.filter((i) => i.ver);

  return (
    <section className="overflow-clip rounded-[24px] bg-white shadow-[inset_0_0_0_1px_var(--color-line)]">
      <header className="px-4 pb-2 pt-4 sm:px-5">
        <h2 className="text-[15px] font-semibold">Anota lo que pasó</h2>
        <p className="mt-0.5 text-[12.5px] text-ink-2">Toca una línea. Cada una pide poco y se guarda al momento.</p>
      </header>
      <ul className="divide-y divide-mist">
        {visibles.map((i) => {
          const on = abierto === i.id;
          return (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => setAbierto(on ? null : i.id)}
                aria-expanded={on}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left sm:px-5"
              >
                <span className={cx("size-2.5 shrink-0 rounded-full", i.hecho ? "bg-progress" : i.id === sugerida ? "bg-action" : "bg-line")} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 text-[15px] font-semibold">
                    {i.titulo}
                    {i.id === sugerida && !i.hecho && (
                      <span className="rounded-full bg-action/10 px-2 py-0.5 text-[11px] font-semibold text-action">Toca ahora</span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[12.5px] text-ink-2">{i.hecho ?? i.sub}</span>
                </span>
                <span className={cx("grid size-8 shrink-0 place-items-center rounded-full bg-mist text-[18px] leading-none transition", on && "rotate-45")}>
                  +
                </span>
              </button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-5 sm:px-5">
                      {i.hecho && <p className="mb-3 text-[12.5px] text-ink-2">{i.sub}</p>}
                      {i.cuerpo}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
