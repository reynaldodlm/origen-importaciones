"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { mensajeDeError } from "@/lib/errores";
import { COOKIE_FUENTE } from "@/lib/negocio";

/**
 * Lo que guarda el panel de la operación real. Cada acción llama una función de la base
 * (supabase/propuestas/20261229_operacion_real.sql), que vuelve a revisar papel, lado (real o prueba) y reglas.
 */
export type Resultado = { ok: true; msg: string } | { ok: false; error: string } | null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

const txt = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" && v.trim() ? v.trim() : null;
};
const id = (fd: FormData, k: string) => {
  const v = txt(fd, k);
  return v && UUID.test(v) ? v : null;
};
const fecha = (fd: FormData, k: string) => {
  const v = txt(fd, k);
  return v && FECHA.test(v) ? v : null;
};
/** Acepta «18,200.50» o «18200.5». */
const monto = (fd: FormData, k: string) => {
  const v = txt(fd, k)?.replace(/[\s,$]/g, "");
  if (!v) return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : NaN;
};
const si = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "si";

async function llamar(fn: string, args: Record<string, unknown>, msg: string): Promise<Resultado> {
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: mensajeDeError(error) };
  revalidatePath("/admin", "layout");
  return { ok: true, msg };
}

const falta = (que: string): Resultado => ({ ok: false, error: `Falta ${que}.` });

/** Moneda y tipo de cambio: en pesos no se pide tipo de cambio. */
function moneda(fd: FormData) {
  const currency = txt(fd, "moneda") ?? "MXN";
  const fx = currency === "MXN" ? null : monto(fd, "tc");
  return { currency, fx };
}

export async function elegirFuente(fuente: "real" | "ejemplo") {
  const c = await cookies();
  c.set(COOKIE_FUENTE, fuente === "real" ? "real" : "ejemplo", { path: "/admin", httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/admin", "layout");
}

export async function guardarProveedor(_: Resultado, fd: FormData): Promise<Resultado> {
  const name = txt(fd, "nombre");
  if (!name) return falta("el nombre de la fábrica");
  return llamar(
    "save_supplier",
    { _id: id(fd, "id"), _name: name, _country: txt(fd, "pais") ?? "CN", _city: txt(fd, "ciudad"), _category: txt(fd, "giro"), _contact: txt(fd, "contacto") },
    "Fábrica guardada.",
  );
}

export async function guardarEspecialista(_: Resultado, fd: FormData): Promise<Resultado> {
  const name = txt(fd, "nombre");
  if (!name) return falta("el nombre");
  return llamar(
    "save_specialist",
    { _id: id(fd, "id"), _name: name, _kind: txt(fd, "tipo") ?? "otro", _city: txt(fd, "ciudad"), _contact: txt(fd, "contacto"), _notes: txt(fd, "nota") },
    "Especialista guardado.",
  );
}

export async function siguientePaso(_: Resultado, fd: FormData): Promise<Resultado> {
  const req = id(fd, "req");
  if (!req) return falta("la operación");
  const due = fecha(fd, "fecha");
  if (!due) return falta("para cuándo");
  return llamar(
    "set_next_step",
    { _req: req, _what: txt(fd, "que"), _owner_role: txt(fd, "papel"), _due: due, _owner: id(fd, "persona") },
    "Listo, ya se ve en Hoy.",
  );
}

export async function pasoHecho(_: Resultado, fd: FormData): Promise<Resultado> {
  const step = id(fd, "paso");
  if (!step) return falta("el paso");
  return llamar("done_next_step", { _step: step }, "Marcado como hecho.");
}

export async function modoGanancia(_: Resultado, fd: FormData): Promise<Resultado> {
  const req = id(fd, "req");
  if (!req) return falta("la operación");
  return llamar("set_profit_mode", { _req: req, _mode: txt(fd, "modo") }, "Guardado.");
}

export async function anotarCosto(_: Resultado, fd: FormData): Promise<Resultado> {
  const req = id(fd, "req");
  if (!req) return falta("la operación");
  const amount = monto(fd, "monto");
  if (amount === null) return falta("cuánto");
  const { currency, fx } = moneda(fd);
  return llamar(
    "add_cost",
    {
      _req: req,
      _concept: txt(fd, "concepto"),
      _amount: amount,
      _currency: currency,
      _fx: fx,
      _description: txt(fd, "detalle"),
      _estimated: si(fd, "estimado"),
    },
    "Costo anotado.",
  );
}

export async function anularCosto(_: Resultado, fd: FormData): Promise<Resultado> {
  const cost = id(fd, "costo");
  if (!cost) return falta("el costo");
  return llamar("void_cost", { _cost: cost, _reason: txt(fd, "motivo") ?? "Anotado por error" }, "Costo anulado. Queda en la bitácora.");
}

export async function ordenCompra(_: Resultado, fd: FormData): Promise<Resultado> {
  const req = id(fd, "req");
  const supplier = id(fd, "fabrica");
  if (!req) return falta("la operación");
  if (!supplier) return falta("elegir la fábrica");
  const amount = monto(fd, "monto");
  if (amount === null) return falta("el monto de la orden");
  const placed = fecha(fd, "colocada");
  if (!placed) return falta("cuándo se ordenó");
  const { currency, fx } = moneda(fd);
  return llamar(
    "save_purchase_order",
    {
      _req: req,
      _supplier: supplier,
      _amount: amount,
      _currency: currency,
      _fx: fx,
      _placed_on: placed,
      _ready_on: fecha(fd, "lista"),
      _notes: txt(fd, "nota"),
    },
    "Orden guardada.",
  );
}

export async function estadoCompra(_: Resultado, fd: FormData): Promise<Resultado> {
  const req = id(fd, "req");
  if (!req) return falta("la operación");
  return llamar("set_purchase_status", { _req: req, _status: txt(fd, "estado"), _ready_on: fecha(fd, "lista") }, "Guardado.");
}

export async function pagoFabrica(_: Resultado, fd: FormData): Promise<Resultado> {
  const req = id(fd, "req");
  if (!req) return falta("la operación");
  const amount = monto(fd, "monto");
  if (amount === null) return falta("cuánto");
  const { currency, fx } = moneda(fd);
  return llamar(
    "add_supplier_payment",
    {
      _req: req,
      _label: txt(fd, "concepto"),
      _amount: amount,
      _currency: currency,
      _fx: fx,
      _due_on: fecha(fd, "fecha"),
      _after_quality: si(fd, "despues_calidad"),
    },
    "Pago programado. Finanzas lo marca pagado cuando salga el dinero.",
  );
}

export async function marcarPagado(_: Resultado, fd: FormData): Promise<Resultado> {
  const payment = id(fd, "pago");
  const paid = fecha(fd, "fecha");
  if (!payment) return falta("el pago");
  if (!paid) return falta("el día en que se pagó");
  return llamar("mark_supplier_paid", { _payment: payment, _paid_on: paid, _reference: txt(fd, "referencia") }, "Marcado como pagado.");
}

export async function anularPagoFabrica(_: Resultado, fd: FormData): Promise<Resultado> {
  const payment = id(fd, "pago");
  if (!payment) return falta("el pago");
  return llamar("void_supplier_payment", { _payment: payment, _reason: txt(fd, "motivo") ?? "Ya no va" }, "Pago anulado. Queda en la bitácora.");
}

export async function programarCalidad(_: Resultado, fd: FormData): Promise<Resultado> {
  const req = id(fd, "req");
  const on = fecha(fd, "fecha");
  if (!req) return falta("la operación");
  if (!on) return falta("el día de la revisión");
  return llamar("schedule_inspection", { _req: req, _scheduled_on: on, _specialist: id(fd, "especialista") }, "Revisión programada.");
}

export async function cerrarCalidad(_: Resultado, fd: FormData): Promise<Resultado> {
  const ins = id(fd, "revision");
  const on = fecha(fd, "fecha");
  if (!ins) return falta("la revisión");
  if (!on) return falta("el día en que se revisó");
  return llamar("close_inspection", { _inspection: ins, _result: txt(fd, "resultado"), _done_on: on, _note: txt(fd, "nota") }, "Resultado guardado.");
}

export async function guardarEnvio(_: Resultado, fd: FormData): Promise<Resultado> {
  const req = id(fd, "req");
  if (!req) return falta("la operación");
  return llamar(
    "save_shipment",
    {
      _req: req,
      _mode: txt(fd, "modo"),
      _reference: txt(fd, "referencia"),
      _origin: txt(fd, "origen"),
      _dest_port: txt(fd, "puerto"),
      _departed_on: fecha(fd, "salio"),
      _eta: fecha(fd, "llega"),
      _arrived_on: fecha(fd, "llego"),
      _forwarder: id(fd, "flete"),
      _customs_agent: id(fd, "agente"),
      _customs_missing: txt(fd, "falta"),
      _released_on: fecha(fd, "liberado"),
    },
    "Envío guardado.",
  );
}

export async function guardarAlmacen(_: Resultado, fd: FormData): Promise<Resultado> {
  const req = id(fd, "req");
  if (!req) return falta("la operación");
  const bultos = monto(fd, "bultos");
  return llamar(
    "save_warehouse",
    {
      _req: req,
      _warehouse: txt(fd, "bodega"),
      _received_on: fecha(fd, "entro"),
      _packages: bultos === null || Number.isNaN(bultos) ? null : Math.round(bultos),
      _note: txt(fd, "nota"),
      _delivery_on: fecha(fd, "entrega"),
      _delivered_on: fecha(fd, "entregado"),
      _received_by: txt(fd, "recibio"),
    },
    "Guardado.",
  );
}
