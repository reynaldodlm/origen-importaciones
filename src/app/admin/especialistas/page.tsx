import type { Metadata } from "next";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, Fila, Lista, NotaFuente, Pill, Tarjeta } from "@/components/negocio/piezas";
import { negocio } from "@/lib/negocio-real";
import { requireStaff } from "@/lib/session";
import { NuevoEspecialista } from "@/components/negocio/directorio";
import { Vacio } from "@/components/negocio/piezas";

export const metadata: Metadata = { title: "Especialistas" };

export default async function Especialistas() {
  const n = await negocio();
  const s = await requireStaff();
  const puede = n.fuente === "real" && !n.faltaBase && s.staffRoles.some((r) => ["direccion", "compras", "logistica", "sourcing"].includes(r));
  return (
    <>
      <Encabezado label="Red · Especialistas" titulo="Quién te ayuda en cada paso" acento="Aduana, calidad y flete" negocio={n} />
      <Cuerpo error={n.error}>
        {puede && (
          <Reveal className="mb-3">
            <NuevoEspecialista />
          </Reveal>
        )}
        <Reveal>
          <Tarjeta>
            {n.especialistas.length === 0 && <Vacio>Aún no hay especialistas guardados.</Vacio>}
            <Lista>
              {n.especialistas.map((e) => (
                <Fila
                  key={e.id}
                  tono="ink"
                  titulo={e.donde ? `${e.nombre} · ${e.donde}` : e.nombre}
                  sub={e.nota}
                  derecha={<Pill tono="muted">{e.papel}</Pill>}
                />
              ))}
            </Lista>
          </Tarjeta>
        </Reveal>
        <NotaFuente n={n}>Especialistas de ejemplo. Antes de operar de verdad hay que contratar agente aduanal, inspección y flete reales.</NotaFuente>
      </Cuerpo>
    </>
  );
}
