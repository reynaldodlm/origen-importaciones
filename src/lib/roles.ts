/** Nombre de cada papel del equipo, como se lee en pantalla. */
export const ROL_LABEL: Record<string, string> = {
  direccion: "Dirección",
  finanzas: "Finanzas",
  especialista: "Especialista",
  soporte: "Soporte",
  admin_tecnico: "Administración técnica",
  asesor: "Asesor comercial",
  sourcing: "Búsqueda de proveedores",
  compras: "Compras",
  logistica: "Logística",
  almacen: "Almacén",
};
export const rolTexto = (r: string) => ROL_LABEL[r] ?? r.replaceAll("_", " ");

/** Lo que cada papel hace con la operación real (las reglas viven en la base). */
export const PUEDE: Record<string, string> = {
  direccion: "Ve todo y paga a fábricas",
  finanzas: "Confirma cobros y paga a fábricas",
  compras: "Ordena a la fábrica y anota costos",
  sourcing: "Busca fábricas y anota costos",
  asesor: "Atiende a sus clientes y anota costos",
  logistica: "Sigue envío y aduana, sin ver dinero",
  almacen: "Recibe y entrega, sin ver dinero",
  especialista: "Revisa calidad",
  soporte: "Ayuda al cliente",
  admin_tecnico: "Ve todo",
};
