import {
  CLIENTES,
  EQUIPO,
  ESPECIALISTAS,
  PROVEEDORES,
  operaciones,
  type Cliente,
  type Especialista,
  type Operacion,
  type Persona,
  type Proveedor,
} from "@/lib/negocio-ejemplo";

/**
 * Lo que ve cada pantalla del panel: el negocio de ejemplo o el real, nunca los dos juntos.
 * «prueba» marca el lado real visto con una cuenta de demostración: son datos guardados, pero de prueba.
 */
export type Fuente = "ejemplo" | "real";

export type Negocio = {
  fuente: Fuente;
  prueba: boolean;
  /** El cambio de la base todavía no está aplicado: el lado real no tiene dónde leer. */
  faltaBase: boolean;
  /** La base contestó con un error (no por falta del cambio): la pantalla avisa y no suma nada. */
  error?: string;
  /** Quien mira ve costos, ganancia y pagos (en el ejemplo, siempre). */
  veDinero: boolean;
  ops: Operacion[];
  clientes: Cliente[];
  proveedores: Proveedor[];
  especialistas: Especialista[];
  equipo: Persona[];
  cliente: (id: string) => Cliente;
  proveedor: (id?: string) => Proveedor | undefined;
  buscar: (codigo: string) => Operacion | undefined;
};

export function armar(base: Omit<Negocio, "cliente" | "proveedor" | "buscar">): Negocio {
  const sinCliente: Cliente = { id: "", nombre: "Sin cliente", ciudad: "", contacto: "" };
  return {
    ...base,
    cliente: (id) => base.clientes.find((c) => c.id === id) ?? sinCliente,
    proveedor: (id) => (id ? base.proveedores.find((p) => p.id === id) : undefined),
    buscar: (codigo) => base.ops.find((o) => o.codigo.toLowerCase() === codigo.toLowerCase()),
  };
}

export function negocioEjemplo(): Negocio {
  return armar({
    fuente: "ejemplo",
    prueba: false,
    faltaBase: false,
    veDinero: true,
    ops: operaciones(),
    clientes: CLIENTES,
    proveedores: PROVEEDORES,
    especialistas: ESPECIALISTAS,
    equipo: EQUIPO,
  });
}

export const COOKIE_FUENTE = "panel_fuente";
