"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { demoEnabled } from "@/lib/env";
import { DEMO_PERSONAS } from "@/lib/demo";
import { destinoSeguro } from "@/lib/destino";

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

const signUpSchema = z.object({
  full_name: z.string().trim().min(2, "Escribe tu nombre.").max(120),
  org_name: z.string().trim().min(2, "Escribe el nombre completo de tu empresa o déjalo vacío.").max(160).optional(),
  email: z.email("Escribe un correo válido."),
  password: z.string().min(10, "Usa al menos 10 caracteres.").max(72),
});

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({
    full_name: form.get("full_name"),
    org_name: String(form.get("org_name") ?? "").trim() || undefined,
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const siguiente = destinoSeguro(form.get("siguiente"));
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?siguiente=${encodeURIComponent(siguiente)}`,
      data: { full_name: parsed.data.full_name, org_name: parsed.data.org_name },
    },
  });
  if (error) return { error: "No pudimos crear tu cuenta. Revisa el correo o intenta con otra contraseña." };
  if (data.session) redirect(siguiente);
  return { info: "Te mandamos un correo para confirmar tu cuenta. Ábrelo desde este dispositivo." };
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
  redirect(persona.area === "admin" ? "/admin" : "/app");
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/entrar");
}
