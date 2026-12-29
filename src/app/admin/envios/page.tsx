import type { Metadata } from "next";
import Link from "next/link";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Barra, Encabezado, EtapaPill, Fila, Lista, NotaFuente, Tarjeta } from "@/components/negocio/piezas";
import { avanceEnvio, cuando, fechaCorta } from "@/lib/negocio-ejemplo";
import { negocio } from "@/lib/negocio-real";

export const metadata: Metadata = { title: "Envíos" };

export default async function Envios() {
  const n = await negocio();
  const ops = n.ops;
  const camino = ops.filter((o) => o.etapa === "transito" || o.etapa === "aduana");
  const porSalir = ops.filter((o) => o.etapa === "produccion" || o.etapa === "calidad");
  const llegados = ops.filter((o) => o.envio && (o.etapa === "almacen" || o.etapa === "entregada"));

  return (
    <>
      <Encabezado label="Operación · Envíos" titulo={`${camino.length} envíos en camino`} acento={`${porSalir.length} por salir`} negocio={n} />
      <Cuerpo error={n.error}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <Tarjeta titulo="En camino y en aduana">
              <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
                {camino.map((o) => (
                  <Link key={o.codigo} href={`/admin/operaciones/${o.codigo}`} className="rounded-[18px] bg-mist/50 p-4 transition-colors hover:bg-mist">
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold">{o.producto}</span>
                        <span className="block text-[12.5px] text-ink-2">
                          {o.codigo} · {n.cliente(o.clienteId).nombre}
                        </span>
                      </span>
                      <EtapaPill etapa={o.etapa} />
                    </span>
                    <span className="mt-3 flex items-center justify-between text-[12.5px] font-semibold">
                      <span>{o.origen}</span>
                      <span className="text-ink-2">{o.envio!.modo}</span>
                      <span>{o.envio!.puerto}</span>
                    </span>
                    <Barra valor={avanceEnvio(o)} tono={o.etapa === "aduana" ? "pending" : "progress"} className="mt-2" />
                    <span className="mt-2 flex justify-between text-[12px] text-ink-2">
                      <span>Salió {fechaCorta(o.envio!.salida)}</span>
                      <span>
                        {o.etapa === "aduana"
                          ? `En aduana desde ${fechaCorta(o.aduana!.desde)}`
                          : `Llega ${fechaCorta(o.envio!.llegada)}, ${cuando(o.envio!.llegada)}`}
                      </span>
                    </span>
                    {o.aduana?.falta && (
                      <span className="mt-2.5 block rounded-[12px] bg-pending/12 px-3 py-2 text-[12.5px] font-medium text-pending-ink">
                        Falta: {o.aduana.falta}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </Tarjeta>
          </Reveal>
          <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-3 lg:col-span-5">
            <Reveal delay={0.05}>
              <Tarjeta titulo="Por salir de fábrica">
                <Lista>
                  {porSalir.map((o) => (
                    <Fila
                      key={o.codigo}
                      href={`/admin/operaciones/${o.codigo}`}
                      tono="pending"
                      titulo={`${o.producto} · ${o.codigo}`}
                      sub={`${o.origen}, ${o.pais} · ${o.produccion ? `lista ${fechaCorta(o.produccion.lista)}` : ""}`}
                      derecha={<EtapaPill etapa={o.etapa} />}
                    />
                  ))}
                </Lista>
              </Tarjeta>
            </Reveal>
            <Reveal delay={0.08}>
              <Tarjeta titulo="Ya llegaron">
                <Lista>
                  {llegados.map((o) => (
                    <Fila
                      key={o.codigo}
                      href={`/admin/operaciones/${o.codigo}`}
                      tono="progress"
                      titulo={`${o.producto} · ${o.codigo}`}
                      sub={`${o.envio!.puerto} · llegó ${fechaCorta(o.envio!.llegada)}`}
                      derecha={<EtapaPill etapa={o.etapa} />}
                    />
                  ))}
                </Lista>
              </Tarjeta>
            </Reveal>
          </div>
        </div>
        <NotaFuente n={n} />
      </Cuerpo>
    </>
  );
}
