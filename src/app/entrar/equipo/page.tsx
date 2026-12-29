import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { destinoSeguro } from "@/lib/destino";
import { resumenDePortada } from "@/lib/portada";
import { rolTexto } from "@/lib/roles";
import { Marco } from "../marco";
import { salirParaCotizar } from "../actions";

export const metadata: Metadata = { title: "Estás como equipo" };

/**
 * Alguien del equipo quiso cotizar (por ejemplo, contestó la portada). La app del cliente no es para su cuenta,
 * así que se le explica, se le enseña lo que contestó y puede salir para entrar como cliente sin perderlo.
 */
export default async function ComoEquipo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = destinoSeguro(sp.siguiente);
  const s = await getSession();
  if (!s) redirect(`/entrar?siguiente=${encodeURIComponent(next)}`);
  if (s.memberships.length > 0 || s.staffRoles.length === 0) redirect(next);
  const traido = resumenDePortada(next);
  const nombre = s.profile?.full_name?.split(" ")[0];

  return (
    <Marco>
      <h1 className="cond text-[34px] leading-[1.04] sm:text-[44px]">Estás con la cuenta del equipo</h1>
      <p className="mt-2 text-[15px] leading-snug text-ink-2">
        {nombre ? `${nombre}, entraste` : "Entraste"} como {s.staffRoles.map(rolTexto).join(", ").toLowerCase()}. Las solicitudes las mandan los clientes desde
        su cuenta, así que para cotizar hay que entrar como cliente.
      </p>

      {traido && (
        <div className="mt-6 rounded-[20px] bg-[#F3F1E4] p-4">
          <p className="text-[13px] font-medium text-ink-2">Lo que contestaste se guarda</p>
          <p className="mt-1 text-[16px] leading-snug">{traido}</p>
        </div>
      )}

      <form action={salirParaCotizar} className="mt-6">
        <input type="hidden" name="siguiente" value={next} />
        <button className="h-[52px] w-full rounded-[16px] bg-action text-[16px] font-semibold text-white transition hover:brightness-110 active:scale-[0.99]">
          Salir y entrar como cliente
        </button>
      </form>
      <Link
        href="/admin"
        className="mt-2 inline-flex h-[52px] w-full items-center justify-center rounded-[16px] bg-[#ECE8DA] text-[16px] font-semibold text-ink transition hover:bg-ink hover:text-white"
      >
        Seguir en mi panel
      </Link>
    </Marco>
  );
}
