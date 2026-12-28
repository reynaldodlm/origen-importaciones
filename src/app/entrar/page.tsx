import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { demoEnabled, env } from "@/lib/env";
import { DEMO_PERSONAS } from "@/lib/demo";
import { destinoSeguro, modoDeEntrada } from "@/lib/destino";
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

  if (env.configured) {
    const supabase = await supabaseServer();
    const { data } = await supabase.auth.getClaims();
    if (data?.claims?.sub) redirect(next);
  }

  return (
    <Marco>
      {!env.configured && (
        <p className="mb-6 rounded-2xl bg-pending/12 p-4 text-[14px] text-pending-ink">
          Esta copia no tiene la base de datos conectada todavía.
        </p>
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

      <AuthForms initialMode={mode} next={next} />

      {demoEnabled() && (
        <div className="mt-10">
          <div className="flex items-center gap-3 text-[12px] text-ink-2">
            <span className="h-px flex-1 bg-line" />
            Acceso de demostración
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="mt-4 grid gap-2">
            {DEMO_PERSONAS.map((p) => (
              <form key={p.id} action={signInDemo}>
                <input type="hidden" name="persona" value={p.id} />
                <button
                  className="group flex w-full items-center gap-3 rounded-[18px] bg-[#F4F5F7] px-4 py-3 text-left transition hover:bg-[#0B0C0E] hover:text-white"
                >
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-xl text-[13px] font-semibold ${
                      p.area === "admin" ? "bg-ink text-white group-hover:bg-white group-hover:text-ink" : "bg-action text-white"
                    }`}
                  >
                    {p.name.split(" ").map((w) => w[0]).join("")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-medium">{p.role}</span>
                    <span className="block truncate text-[12px] text-ink-2 group-hover:text-white/60">
                      {p.name} · {p.org}
                    </span>
                  </span>
                  <span className="text-ink-2 transition group-hover:translate-x-0.5 group-hover:text-white">→</span>
                </button>
              </form>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-ink-2">Datos ficticios, separados de los reales.</p>
        </div>
      )}
    </Marco>
  );
}
