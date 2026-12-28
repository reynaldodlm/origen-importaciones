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
const PUEDE = {
  propietario: "Puedes ver y enviar todo lo de tu empresa.",
  autorizador: "Puedes enviar solicitudes y responder a tu asesor.",
  lector: "Puedes ver todo, pero no enviar ni responder.",
} as const;

export default async function Cuenta() {
  const s = await requireClient();
  const org = primaryOrg(s);
  const input = "field mt-1.5 h-12 w-full rounded-2xl bg-mist/70 px-4 text-[16px] font-normal outline-none focus:bg-white focus:shadow-[inset_0_0_0_2px_var(--color-action)]";
  return (
    <>
      <PageHeader label="Tus datos y tu empresa" title="Tu cuenta" compact />
      <Cuerpo>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
      <Reveal delay={0.08}>
        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-action text-[22px] font-semibold text-white">
              {(org?.organizations?.name ?? "?").replace(/^Demo · /, "").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] text-ink-2">Tu empresa</p>
              <p className="cond break-words text-[26px] leading-tight sm:text-[32px]">{org?.organizations?.name ?? "Sin empresa"}</p>
            </div>
          </div>
          {org && (
            <div className="mt-6 rounded-2xl bg-mist px-4 py-3.5">
              <p className="flex items-center gap-2 text-[14px] font-semibold">
                <Icon.Lock size={14} /> {ROLE[org.role]}
              </p>
              <p className="mt-1 text-[14px] text-ink-2">{PUEDE[org.role]}</p>
            </div>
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
