import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { demoEnabled, env } from "@/lib/env";
import { DEMO_PERSONAS } from "@/lib/demo";
import { destinoSeguro, modoDeEntrada } from "@/lib/destino";
import { resumenDePortada } from "@/lib/portada";
import { supabaseServer } from "@/lib/supabase/server";
import { AuthForms } from "./forms";
import { Marco } from "./marco";
import { signInDemo } from "./actions";

export const metadata: Metadata = { title: "Entrar" };

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const sp = await searchParams;
  const next = destinoSeguro(sp.siguiente);
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const mode = modoDeEntrada(sp.modo, next);
  const traido = resumenDePortada(next);

  if (env.configured) {
    const supabase = await supabaseServer();
    const { data } = await supabase.auth.getClaims();
    if (data?.claims?.sub) redirect(next);
  }

  return (
    <Marco>
      {!env.configured && (
        <p className="mb-6 rounded-2xl bg-pending/12 p-4 text-[14px] text-pending-ink">Esta copia no tiene la base de datos conectada todavía.</p>
      )}
      {error === "demo" && (
        <p className="mb-6 rounded-2xl bg-pending/12 p-4 text-[14px] text-pending-ink">
          No se pudo entrar con la cuenta demo. Revisa la configuración de la vista previa.
        </p>
      )}
      {error === "enlace" && (
        <p className="mb-6 rounded-2xl bg-pending/12 p-4 text-[14px] text-pending-ink">
          Ese enlace ya no sirve. Entra con tu correo y contraseña, o pide uno nuevo en &ldquo;Olvidé mi contraseña&rdquo;.
        </p>
      )}

      {traido && (
        <div className="mb-7 rounded-[20px] bg-[#F3F1E4] p-4">
          <p className="text-[13px] font-medium text-ink-2">Tu solicitud te espera</p>
          <p className="mt-1 text-[16px] leading-snug">{traido}</p>
          <p className="mt-1 text-[13px] text-ink-2">Al entrar la encuentras con esto ya puesto.</p>
        </div>
      )}

      {demoEnabled() && (
        <div className="mb-9">
          <h1 className="cond text-[34px] leading-[1.04] sm:text-[44px]">{traido ? "Manda tu solicitud" : "Pruébala por dentro"}</h1>
          <p className="mt-2 text-[15px] leading-snug text-ink-2">
            Es una demostración con datos ficticios. Elige con quién entrar{traido ? ": un cliente encuentra tu solicitud lista para mandar." : "."}
          </p>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-2">
            {DEMO_PERSONAS.map((p) => (
              <form key={p.id} action={signInDemo}>
                <input type="hidden" name="persona" value={p.id} />
                <input type="hidden" name="siguiente" value={next} />
                <button className="group flex w-full items-center gap-3 rounded-[18px] bg-[#ECE8DA] px-4 py-3 text-left transition hover:bg-ink hover:text-white">
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-xl text-[13px] font-semibold ${
                      p.area === "admin" ? "bg-ink text-white group-hover:bg-white group-hover:text-ink" : "bg-action text-white"
                    }`}
                  >
                    {p.name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-medium">{p.role}</span>
                    <span className="block truncate text-[12px] text-ink-2 group-hover:text-white/60">
                      {p.name} · {p.ve}
                    </span>
                  </span>
                  <span className="text-ink-2 transition group-hover:translate-x-0.5 group-hover:text-white">→</span>
                </button>
              </form>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-ink-2">Datos ficticios, separados de los reales. Puedes salir y entrar con otra persona cuando quieras.</p>
        </div>
      )}
      <AuthForms initialMode={mode} next={next} registroAbierto={!demoEnabled()} cotizando={Boolean(traido)} />
    </Marco>
  );
}
