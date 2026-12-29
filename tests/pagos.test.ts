import { describe, expect, it } from "vitest";
import { pagosAtrasados, type InstallmentRow, type PaymentRow } from "../src/lib/pagos";

const parte = (position: number, label: string): InstallmentRow => ({
  id: `i${position}`,
  quote_id: "q",
  position,
  label,
  amount_mxn: 1000,
  reference: `R${position}`,
});
const pago = (position: number, status: PaymentRow["status"]): PaymentRow => ({
  id: `p${position}${status}`,
  installment_id: `i${position}`,
  amount_mxn: 1000,
  status,
  reported_at: "2026-12-01T00:00:00Z",
  confirmed_mxn: status === "confirmado" ? 1000 : null,
  reviewed_at: null,
  review_note: null,
});
const tres = [parte(1, "Anticipo"), parte(2, "Al terminar fabricación"), parte(3, "Contra entrega")];

describe("pagos atrasados", () => {
  it("antes de fábrica no avisa nada", () => {
    expect(pagosAtrasados("pago", tres, [])).toEqual([]);
  });
  it("en fábrica, avisa solo el anticipo sin cubrir", () => {
    expect(pagosAtrasados("en_fabrica", tres, []).map((x) => x.i.position)).toEqual([1]);
    expect(pagosAtrasados("en_fabrica", tres, [pago(1, "confirmado")])).toEqual([]);
  });
  it("en camino, avisa el pago de fin de fabricación sin cubrir (como SOL-1005), no el último", () => {
    expect(pagosAtrasados("en_camino", tres, [pago(1, "confirmado")]).map((x) => x.i.label)).toEqual(["Al terminar fabricación"]);
  });
  it("un comprobante en revisión sigue contando como pendiente", () => {
    expect(pagosAtrasados("aduana", tres, [pago(1, "confirmado"), pago(2, "en_revision")]).map((x) => x.st.state)).toEqual(["en_revision"]);
  });
  it("todo cubierto: sin aviso", () => {
    expect(pagosAtrasados("entregada", tres, [pago(1, "confirmado"), pago(2, "confirmado")])).toEqual([]);
  });
  it("un solo pago: es el anticipo", () => {
    expect(pagosAtrasados("en_camino", [parte(1, "Anticipo")], []).length).toBe(1);
  });
});
