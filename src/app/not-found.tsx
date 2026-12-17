import { ButtonLink, Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh flex-1 place-items-center px-6 text-center">
      <div>
        <Logo />
        <p className="mt-10 text-[64px] font-semibold tracking-[-0.04em]">404</p>
        <p className="mt-2 text-[16px] text-ink-2">No encontramos esta página, o no tienes acceso a ella.</p>
        <ButtonLink href="/app" className="mt-8">Ir a mi inicio</ButtonLink>
      </div>
    </main>
  );
}
