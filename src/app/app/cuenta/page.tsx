import type { Metadata } from "next";
import { requireClient, primaryOrg } from "@/lib/session";
import { Button } from "@/components/ui";
import { updateProfile } from "../actions";
import { signOut } from "@/app/entrar/actions";

export const metadata: Metadata = { title: "Cuenta" };

const ROLE = { propietario: "Propietario", autorizador: "Autoriza compras", lector: "Solo lectura" } as const;

export default async function Cuenta() {
  const s = await requireClient();
  const org = primaryOrg(s);
  const input = "mt-1.5 h-12 w-full rounded-xl bg-surface px-4 text-[16px] shadow-[inset_0_0_0_1px_var(--color-line)] outline-none focus:shadow-[inset_0_0_0_2px_var(--color-action)]";
  return (
    <div className="mx-auto max-w-[760px] px-4 pt-6 sm:px-8 lg:pt-12">
      <h1 className="text-[32px] font-semibold tracking-[-0.03em] sm:text-[44px]">Cuenta</h1>
      <div className="mt-8 rounded-[1.5rem] bg-surface p-6 shadow-[0_0_0_1px_var(--color-line)]">
        <p className="text-[13px] text-ink-2">Organización</p>
        <p className="mt-1 text-[18px] font-semibold">{org?.organizations?.name ?? "Sin organización"}</p>
        {org && <p className="mt-1 text-[13px] text-ink-2">Tu acceso: {ROLE[org.role]}</p>}
      </div>
      <form action={updateProfile} className="mt-4 grid gap-4 rounded-[1.5rem] bg-surface p-6 shadow-[0_0_0_1px_var(--color-line)]">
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
      <form action={signOut} className="mt-6">
        <Button variant="ghost">Cerrar sesión</Button>
      </form>
    </div>
  );
}
