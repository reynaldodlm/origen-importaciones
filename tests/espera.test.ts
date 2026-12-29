import { describe, expect, it } from "vitest";
import { espera } from "../src/lib/espera";
import { staffEventText } from "../src/lib/brief";
import { todayMx } from "../src/lib/cotizacion";

const base = { status: "alcance_definido", stage: "alcance", advisor_id: "a", open: 0, openTeam: 0, answered: 0 };

describe("qué espera cada pedido", () => {
  it("sin asesor espera que alguien la tome", () => {
    expect(espera({ ...base, status: "enviada", advisor_id: null })).toEqual({ quien: "equipo", texto: "Que un asesor tome su solicitud" });
  });
  it("preguntas del asesor le tocan al cliente; un «no lo sé» le toca al equipo", () => {
    expect(espera({ ...base, status: "info_solicitada", open: 2, openTeam: 2 }).quien).toBe("cliente");
    expect(espera({ ...base, status: "en_revision", open: 1, openTeam: 0 }).quien).toBe("equipo");
  });
  it("respuestas sin revisar van primero", () => {
    expect(espera({ ...base, status: "info_solicitada", open: 1, openTeam: 1, answered: 1 }).texto).toBe("Que revises 1 respuesta");
  });
  it("cotización: enviada, con cambio y vencida", () => {
    expect(espera({ ...base, stage: "cotizacion", quoteStatus: "enviada", quoteValidUntil: todayMx(5) }).quien).toBe("cliente");
    expect(espera({ ...base, stage: "cotizacion", quoteStatus: "cambio_pedido" }).quien).toBe("equipo");
    expect(espera({ ...base, stage: "cotizacion", quoteStatus: "enviada", quoteValidUntil: todayMx(-1) }).texto).toMatch(/venció/);
  });
  it("pago y seguimiento no inventan cobros", () => {
    expect(espera({ ...base, stage: "pago" }).texto).toBe("Pagar el anticipo");
    expect(espera({ ...base, stage: "pago", paymentInReview: true }).quien).toBe("equipo");
    expect(espera({ ...base, stage: "en_fabrica" }).texto).toBe("El siguiente avance de su pedido");
    expect(espera({ ...base, stage: "entregada" }).quien).toBe("nadie");
  });
});

describe("la bitácora del equipo habla del cliente en tercera persona", () => {
  it("comprobantes y pagos", () => {
    expect(staffEventText("Subiste un comprobante. Finanzas lo revisa.")).toBe("El cliente subió un comprobante. Finanzas lo revisa.");
    expect(staffEventText("No pudimos confirmar tu pago: no llegó")).toBe("No se confirmó el pago del cliente: no llegó");
    expect(staffEventText("Ya toca tu pago 2: Al terminar fabricación. Súbelo en Tus pagos.")).toBe("Se abrió el pago 2 del cliente: Al terminar fabricación");
    expect(staffEventText("Tu pago 2 (Al terminar fabricación) todavía no toca. Tu asesor te explica en el avance.")).toBe("Se volvió a cerrar el pago 2 (Al terminar fabricación)");
  });
});
