"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { demoEnabled } from "@/lib/env";
import { DEMO_PERSONAS } from "@/lib/demo";
import { destinoSeguro, RUTA_NUEVA_CONTRASENA } from "@/lib/destino";
import { mensajeDeContrasena } from "@/lib/errores";

export type AuthState = { error?: string; info?: string } | undefined;

const loginSchema = z.object({
  email: z.email("Escribe un correo válido."),
  password: z.string().min(8, "La contraseña tiene al menos 8 caracteres."),
});

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Correo o contraseña incorrectos." };
  redirect(destinoSeguro(form.get("siguiente")));
}

/** Dirección a la que regresa un enlace de correo. Supabase solo acepta las que estén en su lista de permitidas. */
async function enlaceDeVuelta(siguiente: string) {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}/auth/callback?siguiente=${encodeURIComponent(siguiente)}`;
}

const contrasenaNueva = z.string().min(10, "Usa al menos 10 caracteres.").max(72, "Usa máximo 72 caracteres.");

const signUpSchema = z.object({
  full_name: z.string().trim().min(2, "Escribe tu nombre.").max(120),
  org_name: z.string().trim().min(2, "Escribe el nombre completo de tu empresa o déjalo vacío.").max(160).optional(),
  email: z.email("Escribe un correo válido."),
  password: contrasenaNueva,
});

/** Mientras la demostración está abierta, nadie crea cuentas: lo que guardara quedaría a la vista de los usuarios demo. */
const REGISTRO_CERRADO = "Por ahora es una demostración y no se pueden crear cuentas. Entra con el acceso de demostración.";

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  if (demoEnabled()) return { error: REGISTRO_CERRADO };
  const parsed = signUpSchema.safeParse({
    full_name: form.get("full_name"),
    org_name: String(form.get("org_name") ?? "").trim() || undefined,
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const siguiente = destinoSeguro(form.get("siguiente"));
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: await enlaceDeVuelta(siguiente),
      data: { full_name: parsed.data.full_name, org_name: parsed.data.org_name },
    },
  });
  if (error) return { error: "No pudimos crear tu cuenta. Revisa el correo o intenta con otra contraseña." };
  if (data.session) redirect(siguiente);
  return { info: "Te mandamos un correo para confirmar tu cuenta. Ábrelo desde este dispositivo." };
}

/** Contesta siempre lo mismo: nadie puede averiguar por aquí si un correo tiene cuenta. */
export async function pedirEnlace(_: AuthState, form: FormData): Promise<AuthState> {
  const correo = z.email("Escribe un correo válido.").safeParse(String(form.get("email") ?? "").trim());
  if (!correo.success) return { error: correo.error.issues[0].message };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.resetPasswordForEmail(correo.data, { redirectTo: await enlaceDeVuelta(RUTA_NUEVA_CONTRASENA) });
  if (error) console.error("recuperar contraseña:", error.code ?? error.status);
  return {
    info: "Si ese correo tiene cuenta, ya va un enlace en camino. Ábrelo en este mismo dispositivo. Si no llega en unos minutos, revisa el correo no deseado.",
  };
}

export async function guardarContrasena(_: AuthState, form: FormData): Promise<AuthState> {
  const clave = contrasenaNueva.safeParse(form.get("password"));
  if (!clave.success) return { error: clave.error.issues[0].message };
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/entrar?error=enlace");
  const correo = data.user.email;
  if (DEMO_PERSONAS.some((p) => p.email === correo)) return { error: "Las cuentas de demostración no cambian de contraseña." };
  const { error } = await supabase.auth.updateUser({ password: clave.data });
  if (error) return { error: mensajeDeContrasena(error.code) };
  await supabase.auth.signOut({ scope: "others" });
  redirect("/app");
}

export async function signInDemo(form: FormData) {
  if (!demoEnabled()) redirect("/entrar");
  const persona = DEMO_PERSONAS.find((p) => p.id === form.get("persona"));
  if (!persona) redirect("/entrar");
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({
    email: persona.email,
    password: process.env.DEMO_PASSWORD!,
  });
  if (error) redirect("/entrar?error=demo");
  redirect(persona.area === "admin" ? "/admin" : destinoSeguro(form.get("siguiente")));
}

/** Sale de la cuenta del equipo y vuelve a Entrar con la solicitud de la portada guardada. */
export async function salirParaCotizar(form: FormData) {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect(`/entrar?siguiente=${encodeURIComponent(destinoSeguro(form.get("siguiente")))}`);
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/entrar");
}
