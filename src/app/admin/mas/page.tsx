import type { Metadata } from "next";
import Link from "next/link";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { SPACES } from "@/components/admin-shell";
import { Encabezado, Flecha } from "@/components/negocio/piezas";

export const metadata: Metadata = { title: "Todo el panel" };

const AYUDA: Record<string, string> = {
  "/admin": "Lo que toca hoy y las cifras",
  "/admin/operaciones": "Cada pedido, paso a paso",
  "/admin/compras": "Órdenes y pagos a fábricas",
  "/admin/calidad": "Revisiones antes de pagar",
  "/admin/envios": "Barcos, aviones y aduana",
  "/admin/almacen": "Bodega y entregas",
  "/admin/solicitudes": "Lo que mandan los clientes",
  "/admin/clientes": "Tus clientes",
  "/admin/cotizaciones": "Precios enviados",
  "/admin/dinero": "Quién debe y cuánto ganas",
  "/admin/pagos": "Comprobantes por revisar",
  "/admin/proveedores": "Fábricas en China y Turquía",
  "/admin/especialistas": "Aduana, inspección y flete",
  "/admin/equipo": "Quién hace qué",
  "/admin/bitacora": "Todo lo que pasó",
};

export default function Mas() {
  return (
    <>
      <Encabezado label="Panel" titulo="Todo en un lugar" />
      <Cuerpo>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          {SPACES.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.03}>
              <p className="label px-1 text-ink-2/80">{s.label}</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {s.items.map((it) => (
                  <Link
                    key={it.href}
                    href={it.href}
                    className="card group flex min-h-[92px] flex-col justify-between p-4 transition-transform active:scale-[0.98]"
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-[15px] font-semibold leading-tight">{it.label}</span>
                      <Flecha className="mt-0.5 shrink-0 text-ink-2 transition-transform group-hover:translate-x-0.5" />
                    </span>
                    <span className="mt-2 text-[12px] leading-snug text-ink-2">{AYUDA[it.href]}</span>
                  </Link>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      </Cuerpo>
    </>
  );
}
