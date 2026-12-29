import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { requireStaff } from "@/lib/session";
import { COOKIE_FUENTE, armar, negocioEjemplo, type Fuente, type Negocio } from "@/lib/negocio";
import { etapaIdx, hoyIso, type Cobro, type Costos, type EtapaId, type Operacion, type PagoFabrica } from "@/lib/negocio-ejemplo";
import { PUEDE, rolTexto } from "@/lib/roles";

/* Lo que devuelven ops_board() y op_detail() (supabase/propuestas/20261229_operacion_real.sql). */
export type FilaTablero = {
  request_id: string;
  code: string;
  title: string;
  org_name: string;
  is_demo: boolean;
  status: string;
  stage: string;
  origin_country: string;
  advisor_name: string | null;
  sees_money: boolean;
  price_mxn: number | null;
  next_what: string | null;
  next_owner_role: string | null;
  next_owner_name: string | null;
  next_due: string | null;
  dest_port: string | null;
};

type Costo = {
  id: string;
  concept: string;
  description: string | null;
  amount: number;
  currency: string;
  fx_rate: number;
  amount_mxn: number;
  estimated: boolean;
  voided_at: string | null;
};
type Plazo = {
  id: string;
  position: number;
  label: string;
  amount_mxn: number;
  open: boolean;
  paid_mxn: number;
  review_mxn: number;
  last_paid_on: string | null;
};
type PagoProv = {
  id: string;
  label: string;
  amount: number;
  currency: string;
  amount_mxn: number;
  due_on: string | null;
  after_quality: boolean;
  paid_on: string | null;
  reference: string | null;
  voided_at: string | null;
};
type Revision = {
  id: string;
  scheduled_on: string;
  done_on: string | null;
  result: "programada" | "aprobada" | "con_notas" | "rechazada";
  note: string | null;
  specialist: string | null;
};
type Siguiente = { id: string; what: string; owner_role: string; owner_name: string | null; due_on: string; done_at: string | null };

export type Detalle = {
  sees_money: boolean;
  terms: { profit_mode: "dentro_del_precio" | "servicio_aparte" | null } | null;
  price_mxn: number | null;
  costs: Costo[] | null;
  installments: Plazo[] | null;
  purchase_order: {
    id: string;
    supplier_id: string;
    amount: number;
    currency: string;
    fx_rate: number;
    amount_mxn: number;
    placed_on: string;
    ready_on: string | null;
    status: string;
    notes: string | null;
    supplier: { id: string; name: string; city: string | null; country: string };
  } | null;
  supplier_payments: PagoProv[] | null;
  inspections: Revision[];
  shipment: {
    mode: "maritimo" | "aereo" | "terrestre";
    reference: string | null;
    origin_place: string | null;
    dest_port: string | null;
    departed_on: string | null;
    eta: string | null;
    arrived_on: string | null;
    released_on: string | null;
    customs_missing: string | null;
    forwarder: string | null;
    customs_agent: string | null;
    forwarder_id: string | null;
    customs_agent_id: string | null;
  } | null;
  warehouse: {
    warehouse: string;
    received_on: string | null;
    packages: number | null;
    note: string | null;
    delivery_on: string | null;
    delivered_on: string | null;
    received_by_name: string | null;
  } | null;
  next_steps: Siguiente[];
  events: { at: string; kind: string; message: string; internal: boolean; actor: string | null }[];
};

const PAIS: Record<string, string> = { CN: "China", TR: "Turquía", MX: "México", OTRO: "Otro país", sin_definir: "Por definir" };
export const pais = (c: string) => PAIS[c] ?? c;

const ETAPA_BASE: Record<string, EtapaId> = {
  solicitud: "solicitud",
  alcance: "solicitud",
  proveedores: "proveedores",
  cotizacion: "cotizacion",
  pago: "anticipo",
  en_fabrica: "produccion",
  en_camino: "transito",
  aduana: "aduana",
  entregada: "entregada",
};

/** Sin fecha todavía: queda al final de «después». */
const LEJOS = "9999-12-31";
const n = (x: unknown) => Number(x ?? 0);

/** Convierte lo guardado en la base a la forma que ya leen todas las pantallas del panel. */
export function aOperacion(b: FilaTablero, d: Detalle | null): Operacion {
  let etapa: EtapaId = ETAPA_BASE[b.stage] ?? "solicitud";
  const sube = (e: EtapaId) => {
    if (etapaIdx(e) > etapaIdx(etapa)) etapa = e;
  };
  const sh = d?.shipment;
  const wh = d?.warehouse;
  if (d?.purchase_order) sube("produccion");
  if (d?.inspections.length) sube("calidad");
  if (sh?.departed_on) sube("transito");
  if (sh?.arrived_on && !sh.released_on) sube("aduana");
  if (wh?.received_on) sube("almacen");
  if (wh?.delivered_on) etapa = "entregada";

  const vivos = (d?.costs ?? []).filter((c) => !c.voided_at);
  let costos: Costos | undefined;
  if (vivos.length) {
    const s = (...k: string[]) => vivos.filter((c) => k.includes(c.concept)).reduce((a, c) => a + n(c.amount_mxn), 0);
    costos = {
      producto: s("producto"),
      flete: s("flete"),
      aduana: s("impuestos", "agente_aduanal"),
      entrega: s("entrega", "almacen"),
      inspeccion: s("inspeccion"),
      otros: s("comision", "otro"),
    };
  }
  const precioCliente = d?.price_mxn != null ? n(d.price_mxn) : undefined;
  const total = costos ? Object.values(costos).reduce((a, x) => a + (x ?? 0), 0) : 0;
  // La ganancia es firme solo con el producto y el flete anotados; si no, se dice qué falta y no se suma.
  const faltan = !costos ? [] : [...(costos.producto ? [] : ["el producto"]), ...(costos.flete ? [] : ["el flete"])];
  const faltaCosto =
    precioCliente === undefined
      ? undefined
      : !costos
        ? "Faltan los costos"
        : faltan.length === 2
          ? "Falta el costo del producto y del flete"
          : faltan.length === 1
            ? `Falta el costo de${faltan[0] === "el producto" ? "l producto" : "l flete"}`
            : undefined;

  const cobros: Cobro[] = [];
  for (const i of d?.installments ?? []) {
    const pagado = n(i.paid_mxn);
    if (pagado > 0) cobros.push({ concepto: i.label, monto: pagado, fecha: (i.last_paid_on ?? hoyIso()).slice(0, 10), estado: "cobrado" });
    const resta = Math.round((n(i.amount_mxn) - pagado) * 100) / 100;
    if (resta > 0) {
      const revision = n(i.review_mxn);
      cobros.push({
        concepto: pagado > 0 ? `${i.label} (resto)` : i.label,
        monto: resta,
        fecha: i.open ? hoyIso() : LEJOS,
        estado: "pendiente",
        cuando: i.open ? "Ya le toca" : "Cuando avance la operación",
        nota: revision > 0 ? "con un pago por revisar" : undefined,
      });
    }
  }

  const ordenCancelada = d?.purchase_order?.status === "cancelada";
  const vivosFab = (d?.supplier_payments ?? []).filter((p) => !p.voided_at);
  // Pagos programados por más de lo que vale la orden: se avisa, no se bloquea. Se compara en la moneda de la orden si todos la usan.
  const ord = d?.purchase_order;
  const mismaMoneda = Boolean(ord) && vivosFab.every((p) => p.currency === ord?.currency);
  const programado = vivosFab.reduce((a, p) => a + n(mismaMoneda ? p.amount : p.amount_mxn), 0);
  const tope = ord ? n(mismaMoneda ? ord.amount : ord.amount_mxn) : 0;
  const fmt = (x: number) =>
    mismaMoneda && ord?.currency !== "MXN"
      ? `${x.toLocaleString("es-MX", { maximumFractionDigits: 2 })} ${ord?.currency}`
      : `$${Math.round(x).toLocaleString("es-MX")}`;
  const avisoFabrica = ordenCancelada
    ? "La orden de compra está cancelada: lo pendiente ya no cuenta como deuda. Si se reactiva, cámbiale el estado en la orden."
    : ord && programado > tope + 0.5
      ? `Programaste ${fmt(programado)} a la fábrica y la orden es de ${fmt(tope)}. Revisa si sobra un pago.`
      : undefined;

  const pagosFabrica: PagoFabrica[] = vivosFab
    // Con la orden cancelada, lo ya pagado se queda; lo pendiente no se debe.
    .filter((p) => Boolean(p.paid_on) || ordenCancelada === false)
    .map((p) =>
      p.paid_on
        ? { id: p.id, concepto: p.label, monto: n(p.amount_mxn), fecha: p.paid_on, estado: "pagado" as const }
        : {
            id: p.id,
            concepto: p.label,
            monto: n(p.amount_mxn),
            fecha: p.due_on ?? LEJOS,
            estado: "pendiente" as const,
            cuando: p.due_on ? undefined : p.after_quality ? "Después de calidad" : "Sin fecha",
          },
    );

  const rev = d?.inspections[0];
  const po = d?.purchase_order;
  const modo = sh?.mode === "aereo" ? "Aéreo" : sh?.mode === "terrestre" ? "Terrestre" : "Marítimo";

  return {
    id: b.request_id,
    etapaCliente: b.stage,
    codigo: b.code,
    producto: b.title,
    cantidad: "",
    clienteId: b.org_name,
    pais: (b.origin_country === "TR" ? "Turquía" : "China") as Operacion["pais"],
    origen: sh?.origin_place ?? po?.supplier.city ?? pais(b.origin_country),
    destino: sh?.dest_port ?? b.dest_port ?? "México",
    etapa,
    asesor: b.advisor_name ?? "Sin asesor",
    proveedorId: po?.supplier_id,
    costos,
    costoEstimado: vivos.some((c) => c.estimated),
    precioCliente,
    ganancia: precioCliente !== undefined && costos ? Math.round((precioCliente - total) * 100) / 100 : undefined,
    faltaCosto,
    avisoFabrica,
    modoGanancia: d?.terms?.profit_mode === "servicio_aparte" ? "servicio" : d?.terms?.profit_mode === "dentro_del_precio" ? "precio" : undefined,
    cobros,
    pagosFabrica,
    produccion: po?.ready_on ? { inicio: po.placed_on, lista: po.ready_on } : undefined,
    calidad: rev
      ? { fecha: rev.done_on ?? rev.scheduled_on, estado: rev.result, quien: rev.specialist ?? "Sin especialista", nota: rev.note ?? "" }
      : undefined,
    envio:
      sh?.departed_on && (sh.eta || sh.arrived_on)
        ? { modo, salida: sh.departed_on, llegada: (sh.arrived_on ?? sh.eta)!, puerto: sh.dest_port ?? "", referencia: sh.reference ?? "" }
        : undefined,
    aduana:
      sh?.arrived_on && !sh.released_on
        ? { desde: sh.arrived_on, agente: sh.customs_agent ?? "Sin agente", falta: sh.customs_missing ?? undefined }
        : undefined,
    almacen: wh?.received_on ? { bodega: wh.warehouse, entrada: wh.received_on, bultos: wh.packages ? `${wh.packages} bultos` : "sin contar" } : undefined,
    entrega: wh?.delivered_on || wh?.delivery_on ? { fecha: (wh.delivered_on ?? wh.delivery_on)!, recibio: wh.received_by_name ?? undefined } : undefined,
    siguiente: b.next_what && b.next_due ? { texto: b.next_what, quien: b.next_owner_name ?? rolTexto(b.next_owner_role ?? ""), fecha: b.next_due } : undefined,
    eventos: [...(d?.events ?? [])].reverse().map((e) => ({ fecha: e.at.slice(0, 10), texto: e.message, quien: e.actor ?? "Sistema" })),
  };
}

/** El cambio de la base aún no aplicado: la función no existe. */
const faltaFuncion = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === "PGRST202" || e.code === "42883" || e.code === "42P01" || /could not find the function|does not exist/i.test(e.message ?? "")));

export const fuenteElegida = cache(async (): Promise<{ fuente: Fuente; prueba: boolean }> => {
  const s = await requireStaff();
  const prueba = Boolean(s.profile?.is_demo);
  const c = (await cookies()).get(COOKIE_FUENTE)?.value;
  // Quien entra con una cuenta de demostración empieza en el ejemplo; el equipo real, en su negocio.
  const fuente: Fuente = c === "real" || c === "ejemplo" ? c : prueba ? "ejemplo" : "real";
  return { fuente, prueba };
});

/** El negocio que ve esta pantalla: el de ejemplo o el guardado en la base. Nunca los mezcla. */
export const negocio = cache(async (): Promise<Negocio> => {
  const { fuente, prueba } = await fuenteElegida();
  if (fuente === "ejemplo") return negocioEjemplo();
  const s = await requireStaff();
  const sb = s.supabase;

  const [tablero, prov, esp, equipo] = await Promise.all([
    sb.rpc("ops_board"),
    sb.from("suppliers").select("id, name, country, city, category, created_at, active").order("name"),
    sb.from("specialists").select("id, name, kind, city, contact, notes, active").order("name"),
    sb.rpc("team_board"),
  ]);
  const vacio = { fuente, prueba, veDinero: false, ops: [], clientes: [], proveedores: [], especialistas: [], equipo: [] };
  if (faltaFuncion(tablero.error)) return armar({ ...vacio, faltaBase: true });
  // Cualquier otro error: se avisa y no se arma nada, para no enseñar totales a medias como si fueran completos.
  const fallo = (que: string, e: { message?: string } | null) => (e ? `No cargó ${que}.` : null);
  const primero =
    fallo("el tablero de operaciones", tablero.error) ??
    fallo("las fábricas", prov.error) ??
    fallo("los especialistas", esp.error) ??
    fallo("el equipo", equipo.error);
  if (primero) {
    console.error("negocio real:", tablero.error ?? prov.error ?? esp.error ?? equipo.error);
    return armar({ ...vacio, faltaBase: false, error: primero });
  }
  const filas = ((tablero.data ?? []) as FilaTablero[]).filter((f) => f.status !== "cancelada");
  const respuestas = await Promise.all(filas.map((f) => sb.rpc("op_detail", { _req: f.request_id })));
  const malo = respuestas.findIndex((r) => r.error);
  if (malo >= 0) {
    console.error("negocio real: op_detail", filas[malo].code, respuestas[malo].error);
    return armar({ ...vacio, faltaBase: false, error: `No cargó el detalle de ${filas[malo].code}.` });
  }
  const detalles = respuestas.map((r) => (r.data ?? null) as Detalle | null);
  const ops = filas.map((f, i) => aOperacion(f, detalles[i]));
  const clientes = [...new Set(filas.map((f) => f.org_name))].map((nombre) => ({ id: nombre, nombre, ciudad: "", contacto: "" }));
  const TIPO: Record<string, string> = {
    inspeccion: "Inspección de calidad",
    agente_aduanal: "Agente aduanal",
    flete: "Flete",
    almacen: "Almacén",
    otro: "Otro",
  };

  return armar({
    fuente,
    prueba,
    faltaBase: false,
    veDinero: filas.some((f) => f.sees_money) || s.staffRoles.some((r) => ["direccion", "finanzas", "admin_tecnico"].includes(r)),
    ops,
    clientes,
    proveedores: (
      (prov.data ?? []) as { id: string; name: string; country: string; city: string | null; category: string | null; created_at: string; active: boolean }[]
    )
      .filter((p) => p.active)
      .map((p) => ({ id: p.id, nombre: p.name, pais: pais(p.country), ciudad: p.city ?? "", giro: p.category ?? "", desde: p.created_at.slice(0, 10) })),
    especialistas: (
      (esp.data ?? []) as { id: string; name: string; kind: string; city: string | null; contact: string | null; notes: string | null; active: boolean }[]
    )
      .filter((e) => e.active)
      .map((e) => ({ id: e.id, nombre: e.name, papel: TIPO[e.kind] ?? e.kind, donde: e.city ?? "", nota: [e.contact, e.notes].filter(Boolean).join(" · ") })),
    equipo: ((equipo.data ?? []) as { user_id: string; full_name: string | null; roles: string[]; open_steps: number; overdue_steps: number }[]).map((p) => ({
      id: p.user_id,
      nombre: p.full_name ?? "Sin nombre",
      rol: p.roles.map(rolTexto).join(", "),
      puede: [
        ...p.roles.map((r) => PUEDE[r]).filter(Boolean),
        `${Number(p.open_steps)} ${Number(p.open_steps) === 1 ? "pendiente" : "pendientes"}${Number(p.overdue_steps) ? `, ${p.overdue_steps} ${Number(p.overdue_steps) === 1 ? "atrasado" : "atrasados"}` : ""}`,
      ],
    })),
  });
});

/** Detalle de una operación real, con los ids que necesitan los formularios. */
export async function detalleReal(id: string) {
  const s = await requireStaff();
  const { data } = await s.supabase.rpc("op_detail", { _req: id });
  return (data ?? null) as Detalle | null;
}
