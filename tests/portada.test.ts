import { describe, expect, it } from "vitest";
import { leerPortada, resumenDePortada } from "../src/lib/portada";
import { destinoSeguro } from "../src/lib/destino";

describe("respuestas de la portada", () => {
  it("lee y limpia lo que manda la portada", () => {
    expect(leerPortada({ producto: "  Termos   de acero ", cantidad: "Unas cajas", desde: "turquia", ciudad: "Guadalajara" })).toEqual({
      producto: "Termos de acero",
      cantidad: "Unas cajas",
      origen: "TR",
      destino: "Guadalajara",
    });
  });
  it("ignora valores raros", () => {
    expect(leerPortada({ producto: "<b>", desde: "francia", ciudad: ["a", "b"] })).toEqual({});
    expect(leerPortada({ producto: "x".repeat(500) }).producto).toHaveLength(200);
  });
  it("resume solo destinos de Traer algo", () => {
    expect(resumenDePortada("/app/traer?producto=Sillas&desde=china")).toBe("Sillas · desde China");
    expect(resumenDePortada("/app/pagos?producto=Sillas")).toBeNull();
    expect(resumenDePortada(destinoSeguro("/app/traer?producto=Sillas&cantidad=Un%20contenedor"))).toBe("Sillas · Un contenedor");
  });
});
