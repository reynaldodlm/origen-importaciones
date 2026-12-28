import type { Metadata } from "next";
import { requireClient, primaryOrg } from "@/lib/session";
import { Button } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { Cuerpo, PageHeader } from "@/components/page-header";
import { Icon } from "@/components/icons";
import { updateProfile } from "../actions";
import { signOut } from "@/app/entrar/actions";

export const metadata: Metadata = { title: "Cuenta" };

const ROLE = { propietario: "Propietario", autorizador: "Autoriza compras", lector: "Solo lectura" } as const;

export default async function Cuenta() {
  const s = await requireClient();
  const org = primaryOrg(s);
  const input = "field mt-1.5 h-12 w-full rounded-2xl bg-mist/70 px-4 text-[16px] font-normal outline-none focus:bg-white focus:shadow-[inset_0_0_0_2px_var(--color-action)]";
  return (
    <>
      <PageHeader label="Tú y tu equipo" title="Cuenta" accent={org?.organizations?.name ?? undefined} compact />
      <Cuerpo>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <Reveal delay={0.08}>
        <div className="relative h-full overflow-hidden rounded-[28px] bg-ink p-6 text-white sm:p-8">
          <div className="relative flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-[22px] font-semibold">
              {(org?.organizations?.name ?? "?").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] text-white/55">Organización</p>
              <p className="cond break-words text-[28px] leading-tight sm:text-[36px]">{org?.organizations?.name ?? "Sin organización"}</p>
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
      <form action={updateProfile} className="card grid gap-5 p-6 sm:p-8">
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
      </div>
      <form action={signOut} className="mt-6 px-2">
        <Button variant="ghost">Cerrar sesión</Button>
      </form>
      </Cuerpo>
    </>
  );
}
