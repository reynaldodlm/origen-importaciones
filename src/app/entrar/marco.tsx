import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { Mundo } from "@/components/origen/mundo";
import { MARCA } from "@/lib/marca";

/** Marco común de las pantallas de acceso: el mundo de la portada a un lado, el formulario al otro. */
export function Marco({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh flex-1 bg-[#F3F1E4] text-ink lg:grid-cols-[1.05fr_1fr]">
      <section className="relative isolate flex min-h-[300px] flex-col overflow-clip p-5 sm:min-h-[360px] sm:p-8 lg:sticky lg:top-0 lg:h-dvh lg:min-h-0 lg:self-start lg:p-12">
        <Mundo forma="entrar" className="absolute inset-0 -z-10 h-full w-full" />
        <Link href="/" className="relative inline-flex min-h-11 w-fit items-center" aria-label={`${MARCA.nombre}, inicio`}>
          <Logo />
        </Link>
        <p className="relative mt-3 max-w-[12ch] text-[30px] font-[220] leading-[1.04] tracking-[-0.045em] sm:text-[44px] lg:mt-12 lg:text-[clamp(48px,4.4vw,72px)]">
          Lo que no sepas, lo resolvemos contigo.
        </p>
        <p className="relative mt-4 hidden max-w-[400px] text-[16px] leading-relaxed text-ink-2 lg:block">
          Puedes enviar tu solicitud con huecos. Cada &ldquo;no lo sé&rdquo; se vuelve una pregunta que tu asesor trabaja contigo.
        </p>
        <span className="pointer-events-none absolute right-5 top-6 rounded-full bg-[#F3F1E4]/90 px-2.5 py-1 text-[11px] font-medium text-ink-2 sm:right-8 sm:top-9 lg:top-auto lg:bottom-5">
          Ilustración · Rutas de ejemplo
        </span>
      </section>

      <section className="relative z-10 -mt-6 flex flex-col rounded-t-[28px] bg-white px-5 pb-6 pt-4 shadow-[0_-20px_50px_-30px_rgba(20,32,30,0.35)] sm:px-10 lg:mt-0 lg:rounded-none lg:shadow-none">
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-3 sm:py-8 lg:py-10">{children}</div>
      </section>
    </main>
  );
}
