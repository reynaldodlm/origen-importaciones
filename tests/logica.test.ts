import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUCKETS, tocaAlEquipo, type ColaReq } from "../src/lib/colas";
import { destinoDeEnlace, destinoSeguro, modoDeEntrada, RUTA_NUEVA_CONTRASENA } from "../src/lib/destino";
import { mensajeDeContrasena, mensajeDeError } from "../src/lib/errores";
import { hechas, JOURNEY, journeyAt } from "../src/lib/journey";
import { decimal, limpiarBrief, tituloDe } from "../src/lib/limpiar";

const colas = (r: ColaReq) => BUCKETS.filter((b) => b.test(r)).map((b) => b.id);

describe("colas de Mando", () => {
  it("ninguna solicitud en curso se pierde, con cualquier mezcla de pendientes", () => {
    for (const status of ["enviada", "en_revision", "info_solicitada"])
      for (const openTeam of [0, 1, 2])
        for (const openUnknown of [0, 1, 2])
          for (const answered of [0, 1])
            expect(colas({ status, open: openTeam + openUnknown, openTeam, answered }).length).toBeGreaterThan(0);
  });

  it("un 'no lo sé' sin resolver le toca al equipo, no al cliente", () => {
    const tomada = { status: "en_revision", open: 2, openTeam: 0, answered: 0 };
    expect(colas(tomada)).toEqual(["respuestas"]);
    expect(tocaAlEquipo(tomada)).toBe(true);
    // El cliente ya contestó todo lo suyo, aunque la solicitud siga marcada como "info_solicitada".
    expect(colas({ status: "info_solicitada", open: 2, openTeam: 0, answered: 0 })).toEqual(["respuestas"]);
  });

  it("si faltan respuestas del cliente, espera al cliente", () => {
    const r = { status: "info_solicitada", open: 3, openTeam: 1, answered: 0 };
    expect(colas(r)).toEqual(["cliente"]);
    expect(tocaAlEquipo(r)).toBe(false);
  });

  it("sin pendientes queda lista para alcance, también si se cerraron todas las preguntas", () => {
    expect(colas({ status: "en_revision", open: 0, openTeam: 0, answered: 0 })).toEqual(["listas"]);
    expect(colas({ status: "info_solicitada", open: 0, openTeam: 0, answered: 0 })).toEqual(["listas"]);
  });

  it("lo terminado o cancelado no cuenta como trabajo de hoy", () => {
    for (const status of ["alcance_definido", "cancelada", "borrador"])
      expect(tocaAlEquipo({ status, open: 1, openTeam: 0, answered: 1 })).toBe(false);
  });
});

describe("a dónde volver después de entrar", () => {
  it("conserva la pantalla que la persona quería", () => {
    expect(destinoSeguro("/app/traer?kilo=1")).toBe("/app/traer?kilo=1");
    expect(destinoSeguro("/admin/solicitudes")).toBe("/admin/solicitudes");
    expect(destinoSeguro("/app")).toBe("/app");
  });
  it("nunca sale del sitio", () => {
    for (const malo of ["https://otro.test", "//otro.test", "/appfalsa", "/app\\@otro.test", "/entrar", "", null, undefined, 4])
      expect(destinoSeguro(malo)).toBe("/app");
  });
});

describe("mensajes de error", () => {
  it("los textos técnicos no llegan a la persona", () => {
    for (const m of [
      'new row for relation "requests" violates check constraint "requests_title_check"',
      "permission denied for table requests",
      'invalid input syntax for type uuid: "x"',
      "TypeError: fetch failed",
      "JWT expired",
      "",
    ])
      expect(mensajeDeError({ message: m })).toBe("Algo salió mal. Intenta de nuevo.");
    expect(mensajeDeError(null)).toBe("Algo salió mal. Intenta de nuevo.");
  });

  it("todas las explicaciones que escribe la base sí llegan completas", () => {
    let n = 0;
    for (const dir of ["supabase/migrations", "supabase/propuestas"])
      for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")))
        for (const m of readFileSync(`${dir}/${f}`, "utf8").matchAll(/raise exception '((?:[^']|'')+)'/g)) {
          n++;
          expect(mensajeDeError({ message: m[1] })).toBe(m[1]);
        }
    expect(n).toBeGreaterThan(30);
  });
});

describe("números a medio escribir", () => {
  it("solo deja un punto y respeta los decimales", () => {
    expect(decimal("1.2.3", 7, 3)).toBe("1.23");
    expect(decimal("1,200.5678 kg", 7, 3)).toBe("1200.567");
    expect(decimal("12.345", 9, 2)).toBe("12.34");
    expect(decimal(".", 9, 2)).toBe(".");
  });

  it("un número incompleto no impide guardar lo demás", () => {
    expect(limpiarBrief({ producto: " Termos ", precio_objetivo: { monto: ".", moneda: "MXN" }, textil_kg: "." })).toEqual({ producto: "Termos" });
    expect(limpiarBrief({ precio_objetivo: { monto: "12.", moneda: "USD" }, textil_kg: ".5" })).toEqual({
      precio_objetivo: { monto: "12", moneda: "USD" },
      textil_kg: "0.5",
    });
  });

  it("elegir solo la moneda no cuenta como precio", () => {
    expect(limpiarBrief({ precio_objetivo: { monto: "", moneda: "USD" } })).toEqual({});
  });
});

describe("título de la solicitud", () => {
  it("nunca manda un título que la base rechaza", () => {
    expect(tituloDe("x")).toBe("");
    expect(tituloDe(undefined)).toBe("");
    expect(tituloDe("Termos\nde acero")).toBe("Termos");
    expect(tituloDe("a".repeat(200)).length).toBeLessThan(141);
  });
});

describe("entrar y recuperar el acceso", () => {
  it("quien llega por Cotizar ve primero Crear cuenta, y quien vuelve a su borrador, Entrar", () => {
    expect(modoDeEntrada(undefined, "/app/traer")).toBe("crear");
    expect(modoDeEntrada(undefined, "/app/traer?origen=CN")).toBe("crear");
    expect(modoDeEntrada(undefined, "/app/traer?id=9")).toBe("entrar");
    expect(modoDeEntrada(undefined, "/app/traer?origen=CN&id=9")).toBe("entrar");
    expect(modoDeEntrada(undefined, "/app")).toBe("entrar");
    expect(modoDeEntrada("entrar", "/app/traer")).toBe("entrar");
    expect(modoDeEntrada("crear", "/app")).toBe("crear");
    expect(modoDeEntrada("otro", "/app")).toBe("entrar");
  });

  it("un enlace de correo solo lleva a la contraseña nueva o a un destino propio", () => {
    expect(destinoDeEnlace(RUTA_NUEVA_CONTRASENA)).toBe(RUTA_NUEVA_CONTRASENA);
    expect(destinoDeEnlace("/app/traer?origen=TR")).toBe("/app/traer?origen=TR");
    for (const malo of ["//otro.com", "https://otro.com", "/entrar", RUTA_NUEVA_CONTRASENA + "/../../x", null]) expect(destinoDeEnlace(malo)).toBe("/app");
    // Entrar con contraseña nunca manda a esa pantalla.
    expect(destinoSeguro(RUTA_NUEVA_CONTRASENA)).toBe("/app");
  });

  it("explica en español por qué no se guardó la contraseña", () => {
    expect(mensajeDeContrasena("same_password").includes("distinta")).toBe(true);
    expect(mensajeDeContrasena("weak_password").includes("adivinar")).toBe(true);
    expect(mensajeDeContrasena(undefined).includes("enlace nuevo")).toBe(true);
  });
});

describe("etapas", () => {
  it("es la lista acordada", () => {
    expect([...JOURNEY]).toEqual(["Solicitud", "Alcance", "Proveedores", "Cotización", "Pago", "En fábrica", "En camino", "Aduana", "Entregada"]);
  });

  it("nunca se adelanta al estado real", () => {
    for (const s of ["borrador", "enviada", "en_revision", "info_solicitada", "cancelada", "inventado"]) {
      expect(JOURNEY[journeyAt(s)]).toBe("Solicitud");
      expect(hechas(s)).toBe(0);
    }
    expect(JOURNEY[journeyAt("alcance_definido")]).toBe("Alcance");
    expect(hechas("alcance_definido")).toBe(2);
  });

  it("ninguna pantalla de la app ni del equipo escribe su propia lista", () => {
    const raiz = new URL("../src/app/", import.meta.url);
    for (const area of ["app/", "admin/"])
      for (const f of readdirSync(new URL(area, raiz), { recursive: true }) as string[]) {
        if (!f.endsWith(".tsx")) continue;
        const codigo = readFileSync(new URL(area + f, raiz), "utf8");
        expect(/\[\s*"[^"]+",\s*"(Alcance|Proveedores|Muestras|Cotización)",/.test(codigo)).toBe(false);
      }
  });
});
