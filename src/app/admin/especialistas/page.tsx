import type { Metadata } from "next";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, Fila, Lista, NotaEjemplo, Pill, Tarjeta } from "@/components/negocio/piezas";
import { ESPECIALISTAS } from "@/lib/negocio-ejemplo";

export const metadata: Metadata = { title: "Especialistas" };

export default function Especialistas() {
  return (
    <>
      <Encabezado label="Red · Especialistas" titulo="Quién te ayuda en cada paso" acento="Aduana, calidad y flete" ejemplo />
      <Cuerpo>
        <Reveal>
          <Tarjeta>
            <Lista>
              {ESPECIALISTAS.map((e) => (
                <Fila key={e.id} tono="ink" titulo={`${e.nombre} · ${e.donde}`} sub={e.nota} derecha={<Pill tono="muted">{e.papel}</Pill>} />
              ))}
            </Lista>
          </Tarjeta>
        </Reveal>
        <NotaEjemplo>Especialistas de ejemplo. Antes de operar de verdad hay que contratar agente aduanal, inspección y flete reales.</NotaEjemplo>
      </Cuerpo>
    </>
  );
}
