import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import Image from "next/image";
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
    <main className="grid min-h-dvh flex-1 bg-[#0B0C0E] lg:grid-cols-[1.05fr_1fr]">
      <section className="relative isolate flex min-h-[300px] flex-col justify-between overflow-hidden p-5 text-white sm:min-h-[360px] sm:p-8 lg:sticky lg:top-0 lg:h-dvh lg:min-h-0 lg:self-start lg:p-10">
        <Image src="/visuales/v2/01-puerto-shenzhen.webp" alt="" fill priority sizes="(min-width:1024px) 52vw, 100vw" className="-z-10 object-cover" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(11,12,14,0.95)_8%,rgba(11,12,14,0.35)_55%,rgba(11,12,14,0.55))]" />
        <Link href="/" className="relative">
          <Logo tone="white" />
        </Link>
        <div className="relative">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/50">China · Turquía → México</p>
          <p className="cond mt-3 text-[clamp(44px,7vw,84px)] leading-[1]">
            Lo que no sepas,
            <br />
            <span className="text-[#3D6BFF]">lo resolvemos contigo</span>
          </p>
          <p className="mt-4 hidden max-w-[440px] text-[15px] leading-relaxed text-white/65 sm:block">
            Puedes enviar tu solicitud con huecos. Cada &ldquo;no lo sé&rdquo; se vuelve una pregunta que tu asesor trabaja contigo.
          </p>
          <span className="mt-5 inline-block rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/60 backdrop-blur">Imagen ilustrativa</span>
        </div>
      </section>

      <section className="relative z-10 -mt-6 flex flex-col rounded-t-[28px] bg-white px-5 py-6 sm:px-10 lg:mt-0 lg:rounded-none">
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
        </div>
      </section>
    </main>
  );
}
