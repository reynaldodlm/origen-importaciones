"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx } from "@/components/ui";
import { pedirEnlace, guardarContrasena, signIn, signUp, type AuthState } from "./actions";

export function Field({
  label,
  name,
  type = "text",
  autoComplete,
  required,
  hint,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  hint?: string;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        defaultValue={defaultValue}
        className="mt-1.5 h-[52px] w-full rounded-[14px] bg-[#ECE8DA] px-4 text-[16px] outline-none transition focus:bg-white focus:shadow-[inset_0_0_0_2px_var(--color-action)] field"
      />
      {hint && <span className="mt-1 block text-[12px] text-ink-2">{hint}</span>}
    </label>
  );
}

export function AuthForms({
  initialMode,
  next,
  registroAbierto = true,
  cotizando = false,
}: {
  initialMode: "entrar" | "crear";
  next: string;
  registroAbierto?: boolean;
  /** Viene de la portada con una solicitud a medias. */
  cotizando?: boolean;
}) {
  const [mode, setMode] = useState(registroAbierto ? initialMode : "entrar");
  const [loginState, loginAction, loginPending] = useActionState<AuthState, FormData>(signIn, undefined);
  const [signupState, signupAction, signupPending] = useActionState<AuthState, FormData>(signUp, undefined);
  const state = mode === "entrar" ? loginState : signupState;

  return (
    <div>
      {registroAbierto ? (
        <>
          <h1 className="cond text-[36px] leading-[1.04] sm:text-[46px]">
            {mode === "crear" ? "Empecemos" : cotizando ? "Manda tu solicitud" : "Qué gusto verte"}
          </h1>
          <p className="mt-2 text-[15px] text-ink-2">
            {mode === "crear"
              ? "Crea tu cuenta en un minuto."
              : cotizando
                ? "Entra o crea tu cuenta y la encuentras con lo que ya contestaste."
                : "Entra para cotizar o ver tus operaciones."}
          </p>
        </>
      ) : (
        // En la demostración el acceso de prueba va arriba; esto queda para quien ya tiene cuenta.
        <h2 className="text-[15px] font-semibold text-ink">¿Ya tienes cuenta? Entra con tu correo</h2>
      )}

      {registroAbierto && (
        <div className="mt-7 grid grid-cols-2 rounded-[16px] bg-[#ECE8DA] p-1 text-[14px]" role="tablist">
          {(["entrar", "crear"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={cx("relative h-11 rounded-[12px] font-semibold transition", mode === m ? "text-ink" : "text-ink-2")}
            >
              {mode === m && (
                <motion.span layoutId="tab" className="absolute inset-0 rounded-[12px] bg-white" transition={{ type: "spring", bounce: 0.2, duration: 0.5 }} />
              )}
              <span className="relative">{m === "entrar" ? "Entrar" : "Crear cuenta"}</span>
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={mode} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
          {mode === "entrar" ? (
            <form action={loginAction} className="mt-6 grid gap-4">
              <input type="hidden" name="siguiente" value={next} />
              <Field label="Correo" name="email" type="email" autoComplete="email" required />
              <Field label="Contraseña" name="password" type="password" autoComplete="current-password" required />
              <Button size="lg" disabled={loginPending} className="mt-2 w-full">
                {loginPending ? "Entrando…" : "Entrar"}
              </Button>
              <Link
                href="/entrar/recuperar"
                className="justify-self-center py-2 text-[14px] font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
              >
                Olvidé mi contraseña
              </Link>
            </form>
          ) : (
            <form action={signupAction} className="mt-6 grid gap-4">
              <input type="hidden" name="siguiente" value={next} />
              <Field label="Tu nombre" name="full_name" autoComplete="name" required />
              <Field label="Empresa (opcional)" name="org_name" autoComplete="organization" hint="Si importas como persona, déjalo vacío." />
              <Field label="Correo" name="email" type="email" autoComplete="email" required />
              <Field label="Contraseña" name="password" type="password" autoComplete="new-password" required hint="Al menos 10 caracteres." />
              <Button size="lg" disabled={signupPending} className="mt-2 w-full">
                {signupPending ? "Creando…" : "Crear cuenta"}
              </Button>
            </form>
          )}
        </motion.div>
      </AnimatePresence>

      <Aviso state={state} />
    </div>
  );
}

function Aviso({ state }: { state: AuthState }) {
  return (
    <>
      {state?.error && (
        <p role="alert" className="mt-4 rounded-xl bg-pending/12 px-4 py-3 text-[14px] text-pending-ink">
          {state.error}
        </p>
      )}
      {state?.info && (
        <p role="status" className="mt-4 rounded-xl bg-progress/15 px-4 py-3 text-[14px] text-progress-ink">
          {state.info}
        </p>
      )}
    </>
  );
}

export function PedirEnlace() {
  const [state, action, pending] = useActionState<AuthState, FormData>(pedirEnlace, undefined);
  return (
    <div>
      <h1 className="cond text-[36px] leading-[1.04] sm:text-[46px]">Recupera tu acceso</h1>
      <p className="mt-2 text-[15px] text-ink-2">Te mandamos un enlace para elegir otra contraseña.</p>
      <form action={action} className="mt-6 grid gap-4">
        <Field label="Correo" name="email" type="email" autoComplete="email" required />
        <Button size="lg" disabled={pending} className="mt-2 w-full">
          {pending ? "Enviando…" : "Enviar enlace"}
        </Button>
        <Link href="/entrar?modo=entrar" className="justify-self-center py-2 text-[14px] font-medium text-ink-2 underline underline-offset-4 hover:text-ink">
          Volver a entrar
        </Link>
      </form>
      <Aviso state={state} />
    </div>
  );
}

export function NuevaContrasena() {
  const [state, action, pending] = useActionState<AuthState, FormData>(guardarContrasena, undefined);
  return (
    <div>
      <h1 className="cond text-[36px] leading-[1.04] sm:text-[46px]">Contraseña nueva</h1>
      <p className="mt-2 text-[15px] text-ink-2">Al guardarla se cierra tu sesión en los demás dispositivos.</p>
      <form action={action} className="mt-6 grid gap-4">
        <Field label="Contraseña nueva" name="password" type="password" autoComplete="new-password" required hint="Al menos 10 caracteres." />
        <Button size="lg" disabled={pending} className="mt-2 w-full">
          {pending ? "Guardando…" : "Guardar y entrar"}
        </Button>
      </form>
      <Aviso state={state} />
    </div>
  );
}
