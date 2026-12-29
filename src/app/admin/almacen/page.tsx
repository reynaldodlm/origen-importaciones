import type { Metadata } from "next";
import { Cuerpo } from "@/components/page-header";
import { Reveal } from "@/components/reveal";
import { Encabezado, Fila, Lista, NotaFuente, Pill, Tarjeta, Vacio } from "@/components/negocio/piezas";
import { cuando, fechaCorta } from "@/lib/negocio-ejemplo";
import { negocio } from "@/lib/negocio-real";

export const metadata: Metadata = { title: "Almacén" };

export default async function Almacen() {
  const n = await negocio();
  const ops = n.ops;
  const dentro = ops.filter((o) => o.etapa === "almacen");
  const entregadas = ops.filter((o) => o.etapa === "entregada").sort((a, b) => (b.entrega?.fecha ?? "").localeCompare(a.entrega?.fecha ?? ""));

  return (
    <>
      <Encabezado
        label="Operación · Almacén"
        titulo={dentro.length ? `${dentro.length} ${dentro.length === 1 ? "pedido" : "pedidos"} en bodega` : "Bodega vacía"}
        acento={`${entregadas.length} entregados`}
        negocio={n}
      />
      <Cuerpo error={n.error}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2">
          <Reveal>
            <Tarjeta titulo="En bodega, por entregar">
              {dentro.length ? (
                <Lista>
                  {dentro.map((o) => (
                    <Fila
                      key={o.codigo}
                      href={`/admin/operaciones/${o.codigo}`}
                      tono="pending"
                      titulo={`${o.producto} · ${o.codigo}`}
                      sub={
                        <>
                          {o.almacen!.bodega} · {o.almacen!.bultos} · entró {fechaCorta(o.almacen!.entrada)}
                          {o.siguiente && <span className="mt-1 block font-medium text-ink">Sigue: {o.siguiente.texto}</span>}
                        </>
                      }
                      derecha={<Pill tono="muted">{n.cliente(o.clienteId).ciudad}</Pill>}
                    />
                  ))}
                </Lista>
              ) : (
                <Vacio>No hay nada en bodega.</Vacio>
              )}
            </Tarjeta>
          </Reveal>
          <Reveal delay={0.05}>
            <Tarjeta titulo="Entregados">
              <Lista>
                {entregadas.map((o) => (
                  <Fila
                    key={o.codigo}
                    href={`/admin/operaciones/${o.codigo}`}
                    tono="progress"
                    titulo={`${o.producto} · ${o.codigo}`}
                    sub={`${n.cliente(o.clienteId).nombre} · ${o.entrega ? `${cuando(o.entrega.fecha)}${o.entrega.recibio ? `, recibió ${o.entrega.recibio}` : ""}` : ""}`}
                  />
                ))}
              </Lista>
            </Tarjeta>
          </Reveal>
        </div>
        <NotaFuente n={n} />
      </Cuerpo>
    </>
  );
}
