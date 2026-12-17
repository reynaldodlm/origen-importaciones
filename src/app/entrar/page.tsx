import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { GlobeHero } from "@/components/three/globe-hero";
import { demoEnabled, env } from "@/lib/env";
import { DEMO_PERSONAS } from "@/lib/demo";
import { supabaseServer } from "@/lib/supabase/server";
import { AuthForms } from "./forms";
import { signInDemo } from "./actions";

export const metadata: Metadata = { title: "Entrar" };

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const sp = await searchParams;
  const mode = sp.modo === "crear" ? "crear" : "entrar";
  const next = typeof sp.siguiente === "string" ? sp.siguiente : "/app";
  const error = typeof sp.error === "string" ? sp.error : undefined;

  if (env.configured) {
    const supabase = await supabaseServer();
    const { data } = await supabase.auth.getClaims();
    if (data?.claims?.sub) redirect(next.startsWith("/admin") ? "/admin" : "/app");
  }

  return (
    <main className="grid min-h-dvh flex-1 lg:grid-cols-[1fr_1.05fr]">
      <section className="grain relative hidden overflow-hidden bg-navy p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="relative z-10">
          <Logo tone="white" />
        </Link>
        <div className="relative z-10 mx-auto w-full max-w-[440px]">
          <GlobeHero tiles={false} compact />
        </div>
        <div className="relative z-10">
          <p className="text-[44px] font-semibold leading-[1.05] tracking-[-0.03em]">
            Lo que no sepas,
            <br />
            <span className="text-white/50">lo resolvemos contigo.</span>
          </p>
          <p className="mt-5 max-w-[420px] text-[15px] leading-relaxed text-white/60">
            Puedes enviar tu solicitud con huecos. Cada “no lo sé” se vuelve una pregunta que tu asesor trabaja contigo.
          </p>
        </div>
        <div className="pointer-events-none absolute -right-40 -bottom-40 size-[560px] rounded-full bg-[radial-gradient(circle,rgba(0,64,255,0.45),transparent_65%)]" />
      </section>

      <section className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" className="lg:hidden">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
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
              Ese enlace ya no sirve. Entra con tu correo y contraseña.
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
                      className="group flex w-full items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-left shadow-[0_0_0_1px_var(--color-line)] transition hover:shadow-[0_0_0_1px_var(--color-action),0_12px_28px_-16px_rgba(0,64,255,0.5)]"
                    >
                      <span
                        className={`grid size-9 shrink-0 place-items-center rounded-xl text-[13px] font-semibold ${
                          p.area === "admin" ? "bg-navy text-white" : "bg-action/10 text-action-ink"
                        }`}
                      >
                        {p.name.split(" ").map((w) => w[0]).join("")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-medium">{p.role}</span>
                        <span className="block truncate text-[12px] text-ink-2">
                          {p.name} · {p.org}
                        </span>
                      </span>
                      <span className="text-ink-2 transition group-hover:translate-x-0.5 group-hover:text-action">→</span>
                    </button>
                  </form>
                ))}
              </div>
              <p className="mt-3 text-[12px] text-ink-2">Datos ficticios, separados de los reales.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
