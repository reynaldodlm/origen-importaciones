import { describe, expect, it } from "vitest";
import { briefSchema, clarity, questionsFor } from "../src/lib/brief";

describe("claridad del encargo", () => {
  it("no deja enviar sin producto", () => {
    expect(clarity({}, [], false).canSubmit).toBe(false);
    expect(clarity({ producto: "   " }, [], false).canSubmit).toBe(false);
    expect(clarity({ producto: "Termos de acero 500 ml" }, [], false).canSubmit).toBe(true);
  });

  it("'no lo sé' no suma claridad pero tampoco cuenta como faltante", () => {
    const c = clarity({ producto: "Termos" }, ["cantidad"], false);
    expect(c.unknown).toEqual(["cantidad"]);
    expect(c.missing).not.toContain("cantidad");
    expect(c.percent).toBe(Math.round((3 / 14) * 100));
  });

  it("los campos de ropa por kilo solo cuentan en lotes textiles", () => {
    expect(clarity({ producto: "x" }, [], false).missing).not.toContain("textil_kg");
    expect(clarity({ producto: "x" }, [], true).missing).toContain("textil_kg");
  });

  it("llega a 100% con todo respondido", () => {
    const full = {
      producto: "Pacas de ropa", uso: "reventa" as const, cantidad: "1 contenedor",
      precio_objetivo: { monto: "45.50", moneda: "MXN" as const }, especificaciones: "Algodón",
      referencia: "foto", normas: "NOM-004", fecha_deseada: "2027-03-01", destino: "CDMX",
      textil_tipo: "mixta" as const, textil_kg: "1200.5", textil_calidad: "Grado A",
    };
    expect(clarity(full, [], true).percent).toBe(100);
  });

  it("convierte los 'no lo sé' en preguntas, nunca el producto", () => {
    const q = questionsFor(["producto", "normas", "textil_kg"], false);
    expect(q.map((x) => x.field)).toEqual(["normas"]);
  });

  it("el dinero se guarda como texto decimal y siempre con moneda", () => {
    expect(briefSchema.safeParse({ precio_objetivo: { monto: "12.345", moneda: "MXN" } }).success).toBe(false);
    expect(briefSchema.safeParse({ precio_objetivo: { monto: "12.34" } }).success).toBe(false);
    expect(briefSchema.safeParse({ precio_objetivo: { monto: "12.34", moneda: "USD" } }).success).toBe(true);
  });

  it("rechaza campos inventados", () => {
    expect(briefSchema.safeParse({ producto: "x", proveedor_secreto: "y" }).success).toBe(false);
  });
});
