/**
 * NEGOCIO DE EJEMPLO para enseñar cómo se administraría Otramar de punta a punta.
 *
 * Todo lo de este archivo es inventado y se muestra marcado como ejemplo: clientes, fábricas,
 * personas, montos, márgenes y fechas. No son precios, tarifas, tiempos ni proveedores reales,
 * y Rey todavía no ha dado porcentajes de ganancia. No se guarda en la base de datos.
 *
 * Los montos están en pesos (MXN) y los totales se calculan aquí, para que cada pantalla
 * (Centro de comando, Operaciones, Compras, Dinero…) diga lo mismo.
 * Las fechas son relativas a hoy: el ejemplo siempre se ve al día.
 */

export const ETAPAS = [
  { id: "solicitud", label: "Solicitud", corto: "Solicitud" },
  { id: "proveedores", label: "Buscando fábrica", corto: "Fábrica" },
  { id: "cotizacion", label: "Cotización", corto: "Cotización" },
  { id: "anticipo", label: "Anticipo", corto: "Anticipo" },
  { id: "produccion", label: "En producción", corto: "Producción" },
  { id: "calidad", label: "Revisión de calidad", corto: "Calidad" },
  { id: "transito", label: "En camino", corto: "En camino" },
  { id: "aduana", label: "En aduana", corto: "Aduana" },
  { id: "almacen", label: "En almacén", corto: "Almacén" },
  { id: "entregada", label: "Entregada", corto: "Entregada" },
] as const;
export type EtapaId = (typeof ETAPAS)[number]["id"];
export const etapaIdx = (e: EtapaId) => ETAPAS.findIndex((x) => x.id === e);
export const etapaLabel = (e: EtapaId) => ETAPAS[etapaIdx(e)].label;

/** Fecha de hoy + n días, en México, como AAAA-MM-DD. */
export function dia(n: number) {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
  const d = new Date(`${hoy}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const hoyIso = () => dia(0);

/** Días entre hoy y una fecha (negativo: ya pasó). */
export function diasDesdeHoy(iso: string) {
  return Math.round((new Date(`${iso}T12:00:00Z`).getTime() - new Date(`${hoyIso()}T12:00:00Z`).getTime()) / 86400000);
}

export type Cliente = { id: string; nombre: string; ciudad: string; contacto: string };
export type Proveedor = { id: string; nombre: string; pais: string; ciudad: string; giro: string; desde: string };
export type Especialista = { id: string; nombre: string; papel: string; donde: string; nota: string };
export type Persona = { id: string; nombre: string; rol: string; puede: string[] };

/** `cuando` reemplaza la fecha cuando no hay una (en el negocio real los pagos se abren al avanzar). */
export type Cobro = { concepto: string; monto: number; fecha: string; estado: "cobrado" | "pendiente"; cuando?: string; nota?: string };
export type PagoFabrica = { concepto: string; monto: number; fecha: string; estado: "pagado" | "pendiente"; cuando?: string; id?: string };
export type Costos = { producto: number; flete: number; aduana: number; entrega: number; inspeccion: number; otros?: number };
export type Evento = { fecha: string; texto: string; quien: string };

export type Operacion = {
  codigo: string;
  producto: string;
  cantidad: string;
  clienteId: string;
  pais: "China" | "Turquía";
  origen: string;
  destino: string;
  etapa: EtapaId;
  asesor: string;
  proveedorId?: string;
  /** Cuántas fábricas se comparan cuando aún no hay una elegida. */
  comparando?: number;
  costos?: Costos;
  /** Algún costo todavía es estimado. */
  costoEstimado?: boolean;
  /** Precio aprobado por el cliente (negocio real). En el ejemplo sale de costo + ganancia. */
  precioCliente?: number;
  ganancia?: number;
  /** Negocio real: qué costo falta para que la ganancia sea firme («Falta el costo del producto»). Sin firmeza no entra en totales. */
  faltaCosto?: string;
  /** Negocio real: algo que revisar en los pagos a la fábrica (orden cancelada, pagos por más de la orden). Solo avisa. */
  avisoFabrica?: string;
  /** Rey dijo «Las dos»: la ganancia puede ir dentro del precio o cobrarse como servicio aparte. */
  modoGanancia?: "precio" | "servicio";
  cobros: Cobro[];
  pagosFabrica: PagoFabrica[];
  produccion?: { inicio: string; lista: string };
  calidad?: { fecha: string; estado: "programada" | "aprobada" | "con_notas" | "rechazada"; quien: string; nota: string };
  envio?: { modo: "Marítimo" | "Aéreo" | "Terrestre"; salida: string; llegada: string; puerto: string; referencia: string };
  aduana?: { desde: string; agente: string; falta?: string };
  almacen?: { bodega: string; entrada: string; bultos: string };
  entrega?: { fecha: string; recibio?: string };
  siguiente?: { texto: string; quien: string; fecha: string };
  eventos: Evento[];
  /** Solo en el negocio real: el id de la solicitud en la base. */
  id?: string;
  /** Solo en el negocio real: la etapa que ve el cliente en su app. */
  etapaCliente?: string;
};

export const CLIENTES: Cliente[] = [
  { id: "c1", nombre: "Café La Ruta", ciudad: "Guadalajara", contacto: "Mariana" },
  { id: "c2", nombre: "Hogar Brisa", ciudad: "Monterrey", contacto: "Rodrigo" },
  { id: "c3", nombre: "Hotel Alba", ciudad: "Cancún", contacto: "Fernanda" },
  { id: "c4", nombre: "Moda Lince", ciudad: "Ciudad de México", contacto: "Jimena" },
  { id: "c5", nombre: "Ferretera Norte", ciudad: "Hermosillo", contacto: "Arturo" },
  { id: "c6", nombre: "Dulce Mesa", ciudad: "Puebla", contacto: "Paola" },
  { id: "c7", nombre: "Oficinas Cumbre", ciudad: "Querétaro", contacto: "Héctor" },
];

export const PROVEEDORES: Proveedor[] = [
  { id: "p1", nombre: "Fábrica de termos y tazas", pais: "China", ciudad: "Yiwu", giro: "Termos, vasos y tazas", desde: dia(-210) },
  { id: "p2", nombre: "Fábrica de muebles", pais: "China", ciudad: "Foshan", giro: "Sillas y muebles", desde: dia(-160) },
  { id: "p3", nombre: "Fábrica de herramienta", pais: "China", ciudad: "Ningbo", giro: "Herramienta y ferretería", desde: dia(-90) },
  { id: "p4", nombre: "Taller textil", pais: "Turquía", ciudad: "Estambul", giro: "Ropa y cobijas", desde: dia(-140) },
  { id: "p5", nombre: "Fábrica de toallas", pais: "Turquía", ciudad: "Bursa", giro: "Toallas y blancos", desde: dia(-60) },
  { id: "p6", nombre: "Fábrica de iluminación", pais: "China", ciudad: "Shenzhen", giro: "Lámparas LED", desde: dia(-20) },
];

export const ESPECIALISTAS: Especialista[] = [
  { id: "e1", nombre: "Agencia aduanal", papel: "Agente aduanal", donde: "Manzanillo", nota: "Despacha lo que llega por el Pacífico." },
  { id: "e2", nombre: "Agencia aduanal", papel: "Agente aduanal", donde: "Veracruz", nota: "Despacha lo que llega de Turquía." },
  {
    id: "e3",
    nombre: "Inspección en China",
    papel: "Inspector de calidad",
    donde: "Yiwu, Foshan, Ningbo y Shenzhen",
    nota: "Revisa antes de que salga de fábrica.",
  },
  { id: "e4", nombre: "Inspección en Turquía", papel: "Inspector de calidad", donde: "Estambul y Bursa", nota: "Revisa antes de que salga de fábrica." },
  { id: "e5", nombre: "Transporte terrestre", papel: "Transportista", donde: "Del puerto a la bodega o al cliente", nota: "Mueve la carga dentro de México." },
  { id: "e6", nombre: "Consolidadora", papel: "Flete internacional", donde: "Asia y Turquía a México", nota: "Reserva espacio en barco o avión." },
];

export const EQUIPO: Persona[] = [
  { id: "t1", nombre: "Paula Méndez", rol: "Dirección", puede: ["Ve todo el negocio", "Aprueba cotizaciones y pagos a fábricas", "Ve costos y ganancia"] },
  {
    id: "t2",
    nombre: "Daniel Ibarra",
    rol: "Asesor comercial",
    puede: ["Atiende solicitudes y clientes", "Arma y manda cotizaciones", "No ve la ganancia de otros asesores"],
  },
  { id: "t3", nombre: "Sofía Ruiz", rol: "Compras", puede: ["Compara fábricas", "Manda órdenes de compra", "Pide inspecciones de calidad"] },
  { id: "t4", nombre: "Andrés Lara", rol: "Logística", puede: ["Reserva flete", "Sigue envíos y aduana", "Coordina con el agente aduanal"] },
  { id: "t5", nombre: "Carmen Vidal", rol: "Finanzas", puede: ["Confirma pagos de clientes", "Paga a fábricas", "Ve costos y ganancia"] },
  { id: "t6", nombre: "Iván Soto", rol: "Almacén", puede: ["Recibe y cuenta la carga", "Agenda entregas", "Sube fotos de lo recibido"] },
];

const mitad = (n: number) => Math.round(n / 2);

/** Precio al cliente = costo total + ganancia. */
export const costoTotal = (c?: Costos) => (c ? c.producto + c.flete + c.aduana + c.entrega + c.inspeccion + (c.otros ?? 0) : 0);
export const precio = (o: Operacion) => o.precioCliente ?? (o.costos && o.ganancia !== undefined ? costoTotal(o.costos) + o.ganancia : undefined);
export const margen = (o: Operacion) => {
  const p = precio(o);
  return p && o.ganancia !== undefined && !o.faltaCosto ? o.ganancia / p : undefined;
};
/** La ganancia que sí se puede sumar: con precio y con los costos que importan anotados. */
export const gananciaFirme = (o: Operacion) => (o.faltaCosto || precio(o) === undefined ? undefined : o.ganancia);

/** Anticipo y saldo, mitad y mitad, sobre el precio al cliente. */
function cobros(total: number, anticipo: [string, Cobro["estado"]], saldo: [string, Cobro["estado"]]): Cobro[] {
  const a = mitad(total);
  return [
    { concepto: "Anticipo 50%", monto: a, fecha: anticipo[0], estado: anticipo[1] },
    { concepto: "Saldo 50%", monto: total - a, fecha: saldo[0], estado: saldo[1] },
  ];
}
/** A la fábrica: 30% al ordenar y 70% antes de embarcar. */
function pagosFabrica(producto: number, orden: [string, PagoFabrica["estado"]], resto: [string, PagoFabrica["estado"]]): PagoFabrica[] {
  const a = Math.round(producto * 0.3);
  return [
    { concepto: "30% al ordenar", monto: a, fecha: orden[0], estado: orden[1] },
    { concepto: "70% antes de embarcar", monto: producto - a, fecha: resto[0], estado: resto[1] },
  ];
}

function op(
  o: Omit<Operacion, "cobros" | "pagosFabrica"> & { cobros?: (total: number) => Cobro[]; pagosFabrica?: (producto: number) => PagoFabrica[] },
): Operacion {
  const base = { ...o, cobros: [], pagosFabrica: [] } as Operacion;
  const total = precio(base);
  return {
    ...base,
    cobros: total && o.cobros ? o.cobros(total) : [],
    pagosFabrica: o.costos && o.pagosFabrica ? o.pagosFabrica(o.costos.producto) : [],
  };
}

export function operaciones(): Operacion[] {
  return [
    op({
      codigo: "EJ-108",
      producto: "Manteles",
      cantidad: "400 piezas",
      clienteId: "c6",
      pais: "Turquía",
      origen: "Bursa",
      destino: "Puebla",
      etapa: "solicitud",
      asesor: "Sin asesor",
      siguiente: { texto: "Tomar la solicitud y pedir medidas", quien: "Asesor", fecha: dia(0) },
      eventos: [{ fecha: dia(0), texto: "Llegó la solicitud desde la portada", quien: "Cliente" }],
    }),
    op({
      codigo: "EJ-107",
      producto: "Lámparas LED",
      cantidad: "1,200 piezas",
      clienteId: "c2",
      pais: "China",
      origen: "Shenzhen",
      destino: "Monterrey",
      etapa: "proveedores",
      asesor: "Daniel Ibarra",
      comparando: 3,
      siguiente: { texto: "Elegir entre 3 fábricas", quien: "Compras", fecha: dia(0) },
      eventos: [
        { fecha: dia(-4), texto: "Solicitud con alcance listo", quien: "Daniel Ibarra" },
        { fecha: dia(-1), texto: "Llegaron 3 propuestas de fábrica", quien: "Sofía Ruiz" },
      ],
    }),
    op({
      codigo: "EJ-106",
      producto: "Vasos térmicos con logo",
      cantidad: "3,000 piezas",
      clienteId: "c1",
      pais: "China",
      origen: "Yiwu",
      destino: "Guadalajara",
      etapa: "cotizacion",
      asesor: "Daniel Ibarra",
      proveedorId: "p1",
      costos: { producto: 84000, flete: 21000, aduana: 26500, entrega: 5000, inspeccion: 4500 },
      ganancia: 26800,
      modoGanancia: "precio",
      siguiente: { texto: "Llamar al cliente para cerrar la cotización", quien: "Daniel Ibarra", fecha: dia(1) },
      eventos: [
        { fecha: dia(-6), texto: "Muestra aprobada por el cliente", quien: "Daniel Ibarra" },
        { fecha: dia(-2), texto: "Cotización enviada al cliente", quien: "Daniel Ibarra" },
      ],
    }),
    op({
      codigo: "EJ-105",
      producto: "Juego de herramienta",
      cantidad: "600 kits",
      clienteId: "c5",
      pais: "China",
      origen: "Ningbo",
      destino: "Hermosillo",
      etapa: "anticipo",
      asesor: "Daniel Ibarra",
      proveedorId: "p3",
      costos: { producto: 141000, flete: 33000, aduana: 41600, entrega: 12400, inspeccion: 4500 },
      ganancia: 41850,
      modoGanancia: "precio",
      cobros: (t) => cobros(t, [dia(0), "pendiente"], [dia(52), "pendiente"]),
      siguiente: { texto: "Confirmar el anticipo que dice haber pagado", quien: "Finanzas", fecha: dia(0) },
      eventos: [
        { fecha: dia(-9), texto: "Cotización enviada", quien: "Daniel Ibarra" },
        { fecha: dia(-1), texto: "El cliente aprobó la cotización", quien: "Cliente" },
        { fecha: dia(0), texto: "El cliente subió su comprobante de anticipo", quien: "Cliente" },
      ],
    }),
    op({
      codigo: "EJ-104",
      producto: "Ropa por kilo",
      cantidad: "800 kg",
      clienteId: "c4",
      pais: "Turquía",
      origen: "Estambul",
      destino: "Ciudad de México",
      etapa: "produccion",
      asesor: "Daniel Ibarra",
      proveedorId: "p4",
      costos: { producto: 136000, flete: 22400, aduana: 34100, entrega: 5200, inspeccion: 5200 },
      ganancia: 24000,
      modoGanancia: "servicio",
      cobros: (t) => cobros(t, [dia(-12), "cobrado"], [dia(30), "pendiente"]),
      pagosFabrica: (p) => pagosFabrica(p, [dia(-11), "pagado"], [dia(7), "pendiente"]),
      produccion: { inicio: dia(-10), lista: dia(6) },
      calidad: { fecha: dia(6), estado: "programada", quien: "Inspección en Turquía", nota: "Revisar tallas y peso por paca." },
      siguiente: { texto: "Confirmar con el taller la fecha de salida", quien: "Compras", fecha: dia(1) },
      eventos: [
        { fecha: dia(-12), texto: "Anticipo confirmado", quien: "Carmen Vidal" },
        { fecha: dia(-11), texto: "Orden de compra enviada al taller", quien: "Sofía Ruiz" },
        { fecha: dia(-10), texto: "Empezó la producción", quien: "Sofía Ruiz" },
      ],
    }),
    op({
      codigo: "EJ-103",
      producto: "Toallas de algodón",
      cantidad: "1,500 piezas",
      clienteId: "c3",
      pais: "Turquía",
      origen: "Bursa",
      destino: "Cancún",
      etapa: "calidad",
      asesor: "Daniel Ibarra",
      proveedorId: "p5",
      costos: { producto: 118500, flete: 39800, aduana: 27300, entrega: 9600, inspeccion: 5200 },
      ganancia: 30060,
      modoGanancia: "precio",
      cobros: (t) => cobros(t, [dia(-30), "cobrado"], [dia(24), "pendiente"]),
      pagosFabrica: (p) => pagosFabrica(p, [dia(-29), "pagado"], [dia(2), "pendiente"]),
      produccion: { inicio: dia(-28), lista: dia(-1) },
      calidad: { fecha: dia(0), estado: "programada", quien: "Inspección en Turquía", nota: "Revisar gramaje, color y costuras de 80 piezas al azar." },
      siguiente: { texto: "Leer el reporte de calidad y liberar el pago a la fábrica", quien: "Compras", fecha: dia(0) },
      eventos: [
        { fecha: dia(-30), texto: "Anticipo confirmado", quien: "Carmen Vidal" },
        { fecha: dia(-28), texto: "Empezó la producción", quien: "Sofía Ruiz" },
        { fecha: dia(-1), texto: "La fábrica avisó que terminó", quien: "Sofía Ruiz" },
      ],
    }),
    op({
      codigo: "EJ-101",
      producto: "Termos de acero",
      cantidad: "2,000 piezas",
      clienteId: "c1",
      pais: "China",
      origen: "Yiwu",
      destino: "Guadalajara",
      etapa: "transito",
      asesor: "Daniel Ibarra",
      proveedorId: "p1",
      costos: { producto: 96000, flete: 28500, aduana: 31200, entrega: 6800, inspeccion: 4500 },
      ganancia: 33400,
      modoGanancia: "precio",
      cobros: (t) => cobros(t, [dia(-48), "cobrado"], [dia(10), "pendiente"]),
      pagosFabrica: (p) => pagosFabrica(p, [dia(-47), "pagado"], [dia(-17), "pagado"]),
      produccion: { inicio: dia(-45), lista: dia(-19) },
      calidad: { fecha: dia(-18), estado: "aprobada", quien: "Inspección en China", nota: "Sin defectos en 125 piezas revisadas." },
      envio: { modo: "Marítimo", salida: dia(-14), llegada: dia(9), puerto: "Manzanillo", referencia: "Contenedor de ejemplo" },
      siguiente: { texto: "Mandar al agente aduanal la factura y la lista de empaque", quien: "Logística", fecha: dia(3) },
      eventos: [
        { fecha: dia(-48), texto: "Anticipo confirmado", quien: "Carmen Vidal" },
        { fecha: dia(-18), texto: "Calidad aprobada", quien: "Inspección en China" },
        { fecha: dia(-14), texto: "Salió el barco rumbo a Manzanillo", quien: "Andrés Lara" },
      ],
    }),
    op({
      codigo: "EJ-102",
      producto: "Sillas de comedor",
      cantidad: "320 piezas",
      clienteId: "c2",
      pais: "China",
      origen: "Foshan",
      destino: "Monterrey",
      etapa: "aduana",
      asesor: "Daniel Ibarra",
      proveedorId: "p2",
      costos: { producto: 182400, flete: 46000, aduana: 58700, entrega: 14900, inspeccion: 4500 },
      ganancia: 52100,
      modoGanancia: "precio",
      cobros: (t) => cobros(t, [dia(-62), "cobrado"], [dia(-2), "pendiente"]),
      pagosFabrica: (p) => pagosFabrica(p, [dia(-61), "pagado"], [dia(-30), "pagado"]),
      produccion: { inicio: dia(-58), lista: dia(-32) },
      calidad: { fecha: dia(-31), estado: "con_notas", quien: "Inspección en China", nota: "4 sillas con raspón; la fábrica las cambió antes de embarcar." },
      envio: { modo: "Marítimo", salida: dia(-27), llegada: dia(-3), puerto: "Manzanillo", referencia: "Contenedor de ejemplo" },
      aduana: { desde: dia(-3), agente: "Agencia aduanal · Manzanillo", falta: "Carta del cliente para el agente aduanal" },
      siguiente: { texto: "Pedir al cliente la carta para el agente aduanal", quien: "Logística", fecha: dia(0) },
      eventos: [
        { fecha: dia(-31), texto: "Calidad con notas: 4 sillas cambiadas", quien: "Inspección en China" },
        { fecha: dia(-27), texto: "Salió el barco rumbo a Manzanillo", quien: "Andrés Lara" },
        { fecha: dia(-3), texto: "Llegó a Manzanillo; empieza la aduana", quien: "Andrés Lara" },
        { fecha: dia(-2), texto: "Venció el saldo del cliente", quien: "Sistema" },
      ],
    }),
    op({
      codigo: "EJ-109",
      producto: "Tazas de cerámica",
      cantidad: "2,400 piezas",
      clienteId: "c6",
      pais: "China",
      origen: "Yiwu",
      destino: "Puebla",
      etapa: "almacen",
      asesor: "Daniel Ibarra",
      proveedorId: "p1",
      costos: { producto: 62400, flete: 18700, aduana: 19800, entrega: 4300, inspeccion: 4500 },
      ganancia: 20300,
      modoGanancia: "servicio",
      cobros: (t) => cobros(t, [dia(-70), "cobrado"], [dia(-4), "cobrado"]),
      pagosFabrica: (p) => pagosFabrica(p, [dia(-69), "pagado"], [dia(-40), "pagado"]),
      produccion: { inicio: dia(-66), lista: dia(-42) },
      calidad: { fecha: dia(-41), estado: "aprobada", quien: "Inspección en China", nota: "Sin piezas rotas en 200 revisadas." },
      envio: { modo: "Marítimo", salida: dia(-37), llegada: dia(-9), puerto: "Manzanillo", referencia: "Carga consolidada de ejemplo" },
      almacen: { bodega: "Bodega Ciudad de México", entrada: dia(-1), bultos: "48 cajas" },
      siguiente: { texto: "Agendar la entrega con el cliente", quien: "Almacén", fecha: dia(0) },
      eventos: [
        { fecha: dia(-9), texto: "Llegó a Manzanillo", quien: "Andrés Lara" },
        { fecha: dia(-4), texto: "Saldo cobrado; se liberó la aduana", quien: "Carmen Vidal" },
        { fecha: dia(-1), texto: "Entró a la bodega: 48 cajas completas", quien: "Iván Soto" },
      ],
    }),
    op({
      codigo: "EJ-110",
      producto: "Cobijas",
      cantidad: "900 piezas",
      clienteId: "c4",
      pais: "Turquía",
      origen: "Estambul",
      destino: "Ciudad de México",
      etapa: "entregada",
      asesor: "Daniel Ibarra",
      proveedorId: "p4",
      costos: { producto: 99000, flete: 24600, aduana: 23900, entrega: 4100, inspeccion: 5200 },
      ganancia: 28200,
      modoGanancia: "precio",
      cobros: (t) => cobros(t, [dia(-95), "cobrado"], [dia(-12), "cobrado"]),
      pagosFabrica: (p) => pagosFabrica(p, [dia(-94), "pagado"], [dia(-60), "pagado"]),
      produccion: { inicio: dia(-90), lista: dia(-62) },
      calidad: { fecha: dia(-61), estado: "aprobada", quien: "Inspección en Turquía", nota: "Todo conforme a la muestra." },
      envio: { modo: "Marítimo", salida: dia(-57), llegada: dia(-16), puerto: "Veracruz", referencia: "Carga consolidada de ejemplo" },
      entrega: { fecha: dia(-6), recibio: "Jimena" },
      eventos: [
        { fecha: dia(-12), texto: "Saldo cobrado", quien: "Carmen Vidal" },
        { fecha: dia(-6), texto: "Entregada y firmada de recibido", quien: "Iván Soto" },
      ],
    }),
    op({
      codigo: "EJ-111",
      producto: "Sillas de oficina",
      cantidad: "150 piezas",
      clienteId: "c7",
      pais: "China",
      origen: "Foshan",
      destino: "Querétaro",
      etapa: "entregada",
      asesor: "Daniel Ibarra",
      proveedorId: "p2",
      costos: { producto: 112500, flete: 28000, aduana: 30400, entrega: 6900, inspeccion: 4500 },
      ganancia: 27700,
      modoGanancia: "precio",
      cobros: (t) => cobros(t, [dia(-80), "cobrado"], [dia(-12), "pendiente"]),
      pagosFabrica: (p) => pagosFabrica(p, [dia(-79), "pagado"], [dia(-52), "pagado"]),
      produccion: { inicio: dia(-76), lista: dia(-54) },
      calidad: { fecha: dia(-53), estado: "aprobada", quien: "Inspección en China", nota: "Mecanismos probados en 20 sillas." },
      envio: { modo: "Marítimo", salida: dia(-49), llegada: dia(-24), puerto: "Manzanillo", referencia: "Carga consolidada de ejemplo" },
      entrega: { fecha: dia(-20), recibio: "Héctor" },
      siguiente: { texto: "Llamar para cobrar el saldo vencido", quien: "Finanzas", fecha: dia(-12) },
      eventos: [
        { fecha: dia(-20), texto: "Entregada con crédito al cliente", quien: "Iván Soto" },
        { fecha: dia(-12), texto: "Venció el saldo del cliente", quien: "Sistema" },
      ],
    }),
  ];
}

/* ---------- Lecturas que comparten todas las pantallas ---------- */

export const cliente = (id: string) => CLIENTES.find((c) => c.id === id)!;
export const proveedor = (id?: string) => PROVEEDORES.find((p) => p.id === id);
export const buscar = (codigo: string) => operaciones().find((o) => o.codigo.toLowerCase() === codigo.toLowerCase());

/** Ya con precio aprobado por el cliente: anticipo en adelante. */
export const aprobada = (o: Operacion) => etapaIdx(o.etapa) >= etapaIdx("anticipo");
export const activa = (o: Operacion) => o.etapa !== "entregada" || o.cobros.some((c) => c.estado === "pendiente");

export type Pendiente = { op: Operacion; texto: string; quien: string; fecha: string; dias: number };

/** Lo que toca hoy o ya se pasó, lo más atrasado primero. */
export function pendientesHoy(ops = operaciones()): Pendiente[] {
  return ops
    .filter((o) => o.siguiente && diasDesdeHoy(o.siguiente.fecha) <= 0)
    .map((o) => ({ op: o, ...o.siguiente!, dias: diasDesdeHoy(o.siguiente!.fecha) }))
    .sort((a, b) => a.dias - b.dias);
}
export function proximos(ops = operaciones()): Pendiente[] {
  return ops
    .filter((o) => o.siguiente && diasDesdeHoy(o.siguiente.fecha) > 0)
    .map((o) => ({ op: o, ...o.siguiente!, dias: diasDesdeHoy(o.siguiente!.fecha) }))
    .sort((a, b) => a.dias - b.dias);
}

export type CobroDe = Cobro & { op: Operacion; dias: number };
export function cobrosPendientes(ops = operaciones()): CobroDe[] {
  return ops
    .flatMap((o) => o.cobros.filter((c) => c.estado === "pendiente").map((c) => ({ ...c, op: o, dias: diasDesdeHoy(c.fecha) })))
    .sort((a, b) => a.dias - b.dias);
}
/** Lo que ya debía pagarse (vencido) o vence hoy. */
export const teDeben = (ops = operaciones()) => cobrosPendientes(ops).filter((c) => c.dias <= 0);
export const porCobrarDespues = (ops = operaciones()) => cobrosPendientes(ops).filter((c) => c.dias > 0);

export type PagoDe = PagoFabrica & { op: Operacion; dias: number };
export function pagosFabricaPendientes(ops = operaciones()): PagoDe[] {
  return ops
    .flatMap((o) => o.pagosFabrica.filter((p) => p.estado === "pendiente").map((p) => ({ ...p, op: o, dias: diasDesdeHoy(p.fecha) })))
    .sort((a, b) => a.dias - b.dias);
}

export const suma = (xs: { monto: number }[]) => xs.reduce((a, x) => a + x.monto, 0);

/** Quién debe, por cliente: lo vencido y lo que vence hoy. */
export function deudores(ops = operaciones(), quien: (id: string) => Cliente = cliente) {
  const m = new Map<string, { cliente: Cliente; monto: number; peor: number; ops: string[] }>();
  for (const c of teDeben(ops)) {
    const k = c.op.clienteId;
    const cur = m.get(k) ?? { cliente: quien(k), monto: 0, peor: 0, ops: [] };
    cur.monto += c.monto;
    cur.peor = Math.min(cur.peor, c.dias);
    if (!cur.ops.includes(c.op.codigo)) cur.ops.push(c.op.codigo);
    m.set(k, cur);
  }
  return [...m.values()].sort((a, b) => a.peor - b.peor || b.monto - a.monto);
}

export function resumen(ops = operaciones()) {
  const conPrecio = ops.filter(aprobada);
  const ventas = conPrecio.reduce((a, o) => a + (precio(o) ?? 0), 0);
  // La ganancia solo suma operaciones con costos completos; el margen se mide sobre esas mismas ventas.
  const firmes = conPrecio.filter((o) => gananciaFirme(o) !== undefined);
  const ganancia = firmes.reduce((a, o) => a + (gananciaFirme(o) ?? 0), 0);
  const ventasFirmes = firmes.reduce((a, o) => a + (precio(o) ?? 0), 0);
  const enCamino = ops.filter((o) => o.etapa === "transito" || o.etapa === "aduana");
  const porSalir = ops.filter((o) => o.etapa === "produccion" || o.etapa === "calidad");
  return {
    activas: ops.filter(activa).length,
    ventas,
    ganancia,
    margen: ventasFirmes ? ganancia / ventasFirmes : 0,
    /** Operaciones con precio a las que les faltan costos: su ganancia no está en el total. */
    sinCostos: conPrecio.length - firmes.length,
    teDeben: suma(teDeben(ops)),
    vencido: suma(teDeben(ops).filter((c) => c.dias < 0)),
    porCobrarDespues: suma(porCobrarDespues(ops)),
    debesFabricas: suma(pagosFabricaPendientes(ops)),
    enCamino,
    valorEnCamino: enCamino.reduce((a, o) => a + (o.costos?.producto ?? 0), 0),
    porSalir,
    cobrado: ops.reduce((a, o) => a + suma(o.cobros.filter((c) => c.estado === "cobrado")), 0),
  };
}

export const porEtapa = (ops = operaciones()) => ETAPAS.map((e) => ({ ...e, ops: ops.filter((o) => o.etapa === e.id) }));

/** Avance del envío entre salida y llegada, de 0 a 1. */
export function avanceEnvio(o: Operacion) {
  if (!o.envio) return 0;
  const total = diasDesdeHoy(o.envio.llegada) - diasDesdeHoy(o.envio.salida);
  const hecho = -diasDesdeHoy(o.envio.salida);
  return Math.max(0, Math.min(1, total > 0 ? hecho / total : 1));
}

export function bitacora(ops = operaciones()) {
  return ops.flatMap((o) => o.eventos.map((e) => ({ ...e, op: o }))).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/* ---------- Formato ---------- */

export const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-MX")}`;
/** $421 mil · $1.2 millones: para cifras grandes en celular. */
export function pesosCorto(n: number) {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toLocaleString("es-MX", { maximumFractionDigits: 1 })} millones`;
  if (Math.abs(n) >= 1000) return `$${Math.round(n / 1000).toLocaleString("es-MX")} mil`;
  return pesos(n);
}
export const pct = (x: number) => `${Math.round(x * 100)}%`;

export function cuando(iso: string) {
  const d = diasDesdeHoy(iso);
  if (d === 0) return "hoy";
  if (d === 1) return "mañana";
  if (d === -1) return "ayer";
  if (d < 0) return `hace ${-d} días`;
  return `en ${d} días`;
}
export function fechaCorta(iso: string) {
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
}
