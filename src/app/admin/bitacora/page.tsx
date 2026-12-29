import type { Metadata } from "next";
import Link from "next/link";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, NotaEjemplo, Tarjeta } from "@/components/negocio/piezas";
import { bitacora, cuando, fechaCorta } from "@/lib/negocio-ejemplo";

export const metadata: Metadata = { title: "Bitácora" };

export default function Bitacora() {
  const items = bitacora().slice(0, 40);
  const dias = [...new Set(items.map((e) => e.fecha))];
  return (
    <>
      <Encabezado label="Ajustes · Bitácora" titulo="Todo lo que pasó, en orden" ejemplo />
      <Cuerpo>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          {dias.map((d, i) => (
            <Reveal key={d} delay={Math.min(i, 6) * 0.03}>
              <Tarjeta titulo={`${fechaCorta(d)} · ${cuando(d)}`}>
                <ol className="grid grid-cols-[minmax(0,1fr)] gap-2.5 px-1">
                  {items
                    .filter((e) => e.fecha === d)
                    .map((e, j) => (
                      <li key={j} className="text-[13.5px] leading-snug">
                        <Link href={`/admin/operaciones/${e.op.codigo}`} className="font-semibold hover:text-action">
                          {e.op.codigo}
                        </Link>{" "}
                        {e.texto} <span className="text-ink-2">· {e.quien}</span>
                      </li>
                    ))}
                </ol>
              </Tarjeta>
            </Reveal>
          ))}
        </div>
        <NotaEjemplo />
      </Cuerpo>
    </>
  );
}
