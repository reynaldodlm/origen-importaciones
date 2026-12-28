import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/ui";

/** Marco común de las pantallas de acceso: foto a un lado, formulario al otro. */
export function Marco({ children }: { children: ReactNode }) {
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
          {children}
        </div>
      </section>
    </main>
  );
}
