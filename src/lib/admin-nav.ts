/** Menú del sistema del equipo. Vive aparte para que lo usen pantallas del servidor y del navegador. */
export const SPACES = [
  { label: "Hoy", items: [{ href: "/admin", label: "Centro de comando" }] },
  {
    label: "Operación",
    items: [
      { href: "/admin/operaciones", label: "Operaciones" },
      { href: "/admin/compras", label: "Compras" },
      { href: "/admin/calidad", label: "Calidad" },
      { href: "/admin/envios", label: "Envíos" },
      { href: "/admin/almacen", label: "Almacén" },
    ],
  },
  {
    label: "Comercial",
    items: [
      { href: "/admin/solicitudes", label: "Solicitudes" },
      { href: "/admin/clientes", label: "Clientes" },
      { href: "/admin/cotizaciones", label: "Cotizaciones" },
    ],
  },
  {
    label: "Dinero",
    items: [
      { href: "/admin/dinero", label: "Cobros y ganancia" },
      { href: "/admin/pagos", label: "Comprobantes" },
    ],
  },
  {
    label: "Red",
    items: [
      { href: "/admin/proveedores", label: "Proveedores" },
      { href: "/admin/especialistas", label: "Especialistas" },
    ],
  },
  {
    label: "Ajustes",
    items: [
      { href: "/admin/equipo", label: "Equipo y permisos" },
      { href: "/admin/bitacora", label: "Bitácora" },
    ],
  },
];
