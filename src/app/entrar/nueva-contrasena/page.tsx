import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { NuevaContrasena } from "../forms";
import { Marco } from "../marco";

export const metadata: Metadata = { title: "Contraseña nueva" };

/** Se llega desde el enlace del correo, que ya abrió la sesión. Sin sesión, el enlace venció. */
export default async function NuevaContrasenaPage() {
  if (!(await getSession())) redirect("/entrar?error=enlace");
  return (
    <Marco>
      <NuevaContrasena />
    </Marco>
  );
}
