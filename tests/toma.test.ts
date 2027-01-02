import { describe, expect, it } from "vitest";
import { abreAlBajar, cargaPara, indiceDe, PASOS_APERTURA, vistaPara } from "../src/components/muestras/toma-cuadros";

describe("toma en cuadros", () => {
  const nS = 71;
  it("cerrado al llegar y el dedo abre la apertura", () => {
    expect(indiceDe(0, 0, nS)).toBe(0);
    expect(indiceDe(0.05, 1, nS)).toBe(PASOS_APERTURA);
    expect(indiceDe(0.05, 0.5, nS)).toBe(12);
  });
  it("al bajar abre solo y sigue con el resto de la toma", () => {
    expect(abreAlBajar(0.3)).toBe(1);
    expect(indiceDe(0.2, 0, nS)).toBe(12);
    expect(indiceDe(0.3, 0, nS)).toBe(PASOS_APERTURA + 1);
    expect(indiceDe(1, 0, nS)).toBe(PASOS_APERTURA + nS);
    expect(indiceDe(5, 0, nS)).toBe(PASOS_APERTURA + nS);
  });
  it("celular y escritorio usan su propio juego", () => {
    expect(vistaPara(390)).toBe("m");
    expect(vistaPara(1280)).toBe("d");
  });
});

describe("qué va adentro", () => {
  it("solo maquinaria muestra su carga; lo demás, huacales cerrados", () => {
    expect(cargaPara("maquinaria")).toBe("maquinaria");
    expect(cargaPara("ropa")).toBe("general");
    expect(cargaPara(undefined)).toBe("general");
  });
});
