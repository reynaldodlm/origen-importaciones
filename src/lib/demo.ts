import { MARCA } from "@/lib/marca";
/** Personas de demostración. Sus contraseñas viven solo en variables de entorno de vista previa. */
export const DEMO_PERSONAS = [
  {
    id: "otro",
    email: "otro.cliente@demo.origen.test",
    name: "Marina Soto",
    role: "Cliente con un pedido en marcha",
    org: "Demo · Casa Aurora",
    ve: "Cotización aprobada, pagos y avance del envío",
    area: "app",
  },
  {
    id: "cliente",
    email: "cliente.autoriza@demo.origen.test",
    name: "Lucía Ramos",
    role: "Cliente que empieza",
    org: "Demo · Textiles del Norte",
    ve: "Solicitudes recién mandadas y borradores",
    area: "app",
  },
  {
    id: "lector",
    email: "cliente.lector@demo.origen.test",
    name: "Óscar Vela",
    role: "Cliente de solo lectura",
    org: "Demo · Textiles del Norte",
    ve: "Mira lo de su empresa, no aprueba ni paga",
    area: "app",
  },
  {
    id: "asesor",
    email: "asesor@demo.origen.test",
    name: "Daniel Ibarra",
    role: "Asesor comercial",
    org: `Equipo ${MARCA.nombre}`,
    ve: "Recibe solicitudes, pregunta y cotiza",
    area: "admin",
  },
  {
    id: "direccion",
    email: "direccion@demo.origen.test",
    name: "Paula Méndez",
    role: "Dirección",
    org: `Equipo ${MARCA.nombre}`,
    ve: "Todo el negocio: dinero, fábricas y equipo",
    area: "admin",
  },
] as const;

export type DemoId = (typeof DEMO_PERSONAS)[number]["id"];
