import type { Metadata } from "next";
import { requireClient, primaryOrg } from "@/lib/session";
import { Button, Eyebrow } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { SplitHeading } from "@/components/motion/text";
import { Icon } from "@/components/icons";
import { updateProfile } from "../actions";
import { signOut } from "@/app/entrar/actions";

export const metadata: Metadata = { title: "Cuenta" };

const ROLE = { propietario: "Propietario", autorizador: "Autoriza compras", lector: "Solo lectura" } as const;

export default async function Cuenta() {
  const s = await requireClient();
  const org = primaryOrg(s);
  const input = "field mt-1.5 h-12 w-full rounded-xl bg-surface px-4 text-[16px] font-normal shadow-[inset_0_0_0_1px_var(--color-line)] outline-none";
  return (
    <div className="mx-auto max-w-[820px] px-4 pt-6 sm:px-8 lg:pt-14">
      <Eyebrow>Tú y tu equipo</Eyebrow>
      <SplitHeading text="Cuenta" className="mt-3 text-[40px] font-semibold leading-none tracking-[-0.045em] sm:text-[60px]" />
      <Reveal delay={0.08}>
        <div className="navy-lux grain relative mt-10 overflow-hidden rounded-[2rem] p-6 text-white sm:p-8">
          <div className="blueprint-dark pointer-events-none absolute inset-0 opacity-60" aria-hidden />
          <div className="relative flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-[22px] font-semibold">
              {(org?.organizations?.name ?? "?").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] text-white/55">Organización</p>
              <p className="truncate text-[22px] font-semibold tracking-[-0.02em]">{org?.organizations?.name ?? "Sin organización"}</p>
            </div>
          </div>
          {org && (
            <p className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[13px]">
              <Icon.Lock size={14} /> Tu acceso: {ROLE[org.role]}
            </p>
          )}
        </div>
      </Reveal>
      <Reveal delay={0.14}>
      <form action={updateProfile} className="surface-lux mt-4 grid gap-5 rounded-[2rem] p-6 sm:p-8">
        <label className="block text-[13px] font-medium">Nombre<input name="full_name" defaultValue={s.profile?.full_name ?? ""} className={input} /></label>
        <label className="block text-[13px] font-medium">Teléfono<input name="phone" type="tel" defaultValue={s.profile?.phone ?? ""} className={input} /></label>
        <label className="block text-[13px] font-medium">Experiencia importando
          <select name="experience" defaultValue={s.profile?.import_experience ?? ""} className={input}>
            <option value="">Prefiero no decir</option>
            <option value="ninguna">Es mi primera vez</option>
            <option value="algunas">He importado algunas veces</option>
            <option value="frecuente">Importo seguido</option>
          </select>
        </label>
        <p className="text-[13px] text-ink-2">Correo: {s.email}</p>
        <Button className="justify-self-start">Guardar</Button>
      </form>
      </Reveal>
      <form action={signOut} className="mt-6">
        <Button variant="ghost">Cerrar sesión</Button>
      </form>
    </div>
  );
}
