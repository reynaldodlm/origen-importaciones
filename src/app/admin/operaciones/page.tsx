import type { Metadata } from "next";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, EtapaPill, Fila, Filtros, Lista, NotaFuente, Tarjeta, Vacio } from "@/components/negocio/piezas";
import { ETAPAS, cuando, etapaIdx, gananciaFirme, pesos, precio, type EtapaId } from "@/lib/negocio-ejemplo";
import { negocio } from "@/lib/negocio-real";

export const metadata: Metadata = { title: "Operaciones" };

export default async function Operaciones({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const n = await negocio();
  const sp = await searchParams;
  const etapa = typeof sp.etapa === "string" && ETAPAS.some((e) => e.id === sp.etapa) ? (sp.etapa as EtapaId) : null;
  const todas = n.ops;
  const ops = (etapa ? todas.filter((o) => o.etapa === etapa) : todas).sort((a, b) => etapaIdx(a.etapa) - etapaIdx(b.etapa));
  const activas = todas.filter((o) => o.etapa !== "entregada").length;

  return (
    <>
      <Encabezado label="Operación" titulo={`${activas} operaciones activas`} acento={`${todas.length - activas} entregadas`} negocio={n} />
      <Cuerpo error={n.error}>
        <Reveal>
          <Tarjeta>
            <Filtros
              items={[
                { href: "/admin/operaciones", label: "Todas", on: !etapa, n: todas.length },
                ...ETAPAS.map((e) => ({
                  href: `/admin/operaciones?etapa=${e.id}`,
                  label: e.corto,
                  on: etapa === e.id,
                  n: todas.filter((o) => o.etapa === e.id).length,
                })),
              ]}
            />
            <div className="mt-2">
              {ops.length === 0 ? (
                <Vacio>No hay operaciones en esta etapa.</Vacio>
              ) : (
                <Lista>
                  {ops.map((o) => {
                    const p = precio(o);
                    return (
                      <Fila
                        key={o.codigo}
                        href={`/admin/operaciones/${o.codigo}`}
                        icono={
                          <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-mist text-[11px] font-bold tabular text-ink-2">
                            {o.codigo.replace("EJ-", "")}
                          </span>
                        }
                        titulo={
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span>{o.producto}</span>
                            <EtapaPill etapa={o.etapa} />
                          </span>
                        }
                        sub={
                          <>
                            {o.codigo} · {n.cliente(o.clienteId).nombre} · {o.origen} → {o.destino}
                            {o.siguiente && (
                              <span className="mt-1 block font-medium text-ink">
                                Sigue: {o.siguiente.texto} <span className="font-normal text-ink-2">({cuando(o.siguiente.fecha)})</span>
                              </span>
                            )}
                          </>
                        }
                        derecha={
                          p ? (
                            <span className="hidden sm:block">
                              <span className="block tabular text-[14px] font-semibold">{pesos(p)}</span>
                              {gananciaFirme(o) !== undefined ? (
                                <span className="block text-[11.5px] text-progress-ink">gana {pesos(gananciaFirme(o)!)}</span>
                              ) : (
                                <span className="block text-[11.5px] text-pending-ink">faltan costos</span>
                              )}
                            </span>
                          ) : (
                            <span className="hidden text-[12px] text-ink-2 sm:block">Sin precio aún</span>
                          )
                        }
                      />
                    );
                  })}
                </Lista>
              )}
            </div>
          </Tarjeta>
        </Reveal>
        <NotaFuente n={n} />
      </Cuerpo>
    </>
  );
}
