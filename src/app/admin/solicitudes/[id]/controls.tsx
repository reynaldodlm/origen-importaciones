"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx } from "@/components/ui";
import { addNote, adminSignedUrl, defineScope, requestInfo, resolvePending, takeRequest, type AdminResult } from "../../actions";
import { Flag, Icon } from "@/components/icons";

function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<AdminResult>, onOk?: () => void) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
      else onOk?.();
    });
  };
  return { pending, error, run };
}

function ErrorLine({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="mt-2 text-[13px] text-pending-ink">
      {error}
    </p>
  ) : null;
}

const NEXT: Record<string, [string, string]> = {
  alcance: ["Alcance definido", "Lo siguiente es registrar opciones de proveedor."],
  proveedores: ["Comparando proveedores", "Elige una opción y arma la cotización."],
  cotizacion: ["Cotización enviada", "Esperando que el cliente la apruebe o pida un cambio."],
  pago: ["Cotización aprobada", "Lo siguiente es el pago del cliente."],
  en_fabrica: ["En fábrica", "Registra en Seguimiento cada avance para el cliente."],
  en_camino: ["En camino", "Registra en Seguimiento cuando llegue a la aduana."],
  aduana: ["En aduana", "Registra en Seguimiento cuando se entregue."],
  entregada: ["Entregada", "El pedido ya llegó al cliente."],
};

export function AdminActions({
  requestId,
  status,
  stage,
  changeRequested,
  hasAdvisor,
  mine,
  liveCount,
  hasProduct,
  suggestedOrigin,
}: {
  requestId: string;
  status: string;
  stage: string;
  changeRequested?: boolean;
  hasAdvisor: boolean;
  mine: boolean;
  liveCount: number;
  hasProduct: boolean;
  suggestedOrigin: string;
}) {
  const [panel, setPanel] = useState<"none" | "info" | "scope">("none");
  const [qs, setQs] = useState<string[]>([""]);
  const [origin, setOrigin] = useState<"CN" | "TR" | "">(suggestedOrigin === "CN" || suggestedOrigin === "TR" ? suggestedOrigin : "");
  const [summary, setSummary] = useState("");
  const { pending, error, run } = useRun();
  const reviewable = ["enviada", "en_revision", "info_solicitada"].includes(status);
  const canScope = reviewable && liveCount === 0 && hasProduct;

  const next = changeRequested ? (["El cliente pidió un cambio", "Haz una versión nueva de la cotización."] as [string, string]) : NEXT[stage];
  if (!reviewable) {
    return (
      <section className="rounded-[28px] bg-progress/15 p-6">
        <p className="text-[15px] font-semibold text-progress-ink">{status === "alcance_definido" ? (next?.[0] ?? "Alcance definido") : "Sin acciones"}</p>
        <p className="mt-1 text-[13px] text-ink-2">{status === "alcance_definido" ? (next?.[1] ?? "") : "Esta solicitud no admite cambios en este estado."}</p>
      </section>
    );
  }

  return (
    <section className="card p-6">
      <p className="label text-ink-2">Siguiente paso</p>
      {!hasAdvisor || status === "enviada" ? (
        <>
          <p className="mt-2 text-[15px]">{hasAdvisor && !mine ? "Otra persona del equipo la tiene asignada." : "Nadie la ha tomado todavía."}</p>
          <Button className="mt-4 w-full" disabled={pending} onClick={() => run(() => takeRequest(requestId))}>
            {pending ? "Tomando…" : "Tomar solicitud"}
          </Button>
        </>
      ) : (
        <p className="mt-2 text-[15px]">
          {liveCount > 0
            ? `Hay ${liveCount} pendiente${liveCount === 1 ? "" : "s"} por cerrar antes del alcance.`
            : "Puedes definir el alcance o pedir más información."}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          onClick={() => setPanel(panel === "info" ? "none" : "info")}
          className={cx("h-10 rounded-full text-[13px] font-medium transition", panel === "info" ? "bg-ink text-white" : "bg-mist text-ink hover:bg-mist-2")}
        >
          Pedir información
        </button>
        <button
          onClick={() => setPanel(panel === "scope" ? "none" : "scope")}
          disabled={!canScope}
          title={!canScope ? "Cierra los pendientes primero" : undefined}
          className={cx(
            "h-10 rounded-full text-[13px] font-medium transition disabled:opacity-40",
            panel === "scope" ? "bg-progress text-white" : "bg-mist text-ink hover:bg-mist-2",
          )}
        >
          Definir alcance
        </button>
      </div>

      <AnimatePresence initial={false} mode="wait">
        {panel === "info" && (
          <motion.div
            key="info"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 grid gap-2">
              {qs.map((q, i) => (
                <textarea
                  key={i}
                  rows={2}
                  value={q}
                  onChange={(e) => setQs((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
                  placeholder={`Pregunta ${i + 1} para el cliente`}
                  className="w-full resize-none rounded-xl bg-mist/70 px-3 py-2.5 text-[14px] text-ink outline-none shadow-[inset_0_0_0_1px_var(--color-line)] placeholder:text-ink-2/60 focus:shadow-[inset_0_0_0_2px_var(--color-action)]"
                />
              ))}
              <div className="flex items-center justify-between">
                <button onClick={() => setQs((a) => (a.length < 10 ? [...a, ""] : a))} className="text-[13px] font-medium text-ink-2 hover:text-ink">
                  + Otra pregunta
                </button>
                <Button
                  disabled={pending}
                  onClick={() =>
                    run(
                      () => requestInfo(requestId, qs),
                      () => {
                        setQs([""]);
                        setPanel("none");
                      },
                    )
                  }
                >
                  {pending ? "Enviando…" : "Enviar al cliente"}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
        {panel === "scope" && (
          <motion.div
            key="scope"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 grid gap-3">
              <div className="grid grid-cols-2 gap-2">
                {(["CN", "TR"] as const).map((o) => (
                  <button
                    key={o}
                    onClick={() => setOrigin(o)}
                    aria-pressed={origin === o}
                    className={cx("h-11 rounded-xl text-[14px] font-medium", origin === o ? "bg-ink text-white" : "bg-mist text-ink")}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Flag c={o} size={16} />
                      {o === "CN" ? "China" : "Turquía"}
                    </span>
                  </button>
                ))}
              </div>
              <textarea
                rows={5}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Qué vamos a buscar, con qué especificación, cantidad objetivo y criterios de aceptación."
                className="w-full resize-none rounded-xl bg-mist/70 px-3 py-2.5 text-[14px] text-ink outline-none shadow-[inset_0_0_0_1px_var(--color-line)] placeholder:text-ink-2/60 focus:shadow-[inset_0_0_0_2px_var(--color-action)]"
              />
              <p className="text-[12px] text-ink-2">Al confirmar se guarda una versión que ya no se puede editar. El cliente la verá en su expediente.</p>
              <Button
                disabled={pending || !origin}
                onClick={() =>
                  run(
                    () => defineScope(requestId, origin, summary),
                    () => setPanel("none"),
                  )
                }
              >
                {pending ? "Guardando…" : "Confirmar alcance"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <ErrorLine error={error} />
    </section>
  );
}

export function PendingAdmin({
  requestId,
  item,
}: {
  requestId: string;
  item: { id: string; origin: string; question: string; status: string; answer: string | null };
}) {
  const { pending, error, run } = useRun();
  return (
    <div className={cx("rounded-[20px] bg-mist/60 p-4", item.status === "respondido" && "bg-review/15")}>
      <div className="flex items-start gap-3">
        <span className={cx("mt-1.5 size-2 shrink-0 rounded-full", item.status === "abierto" ? "bg-pending" : "bg-review")} />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium">{item.question}</p>
          <p className="text-[12px] text-ink-2">
            {item.origin === "no_lo_se" ? "El cliente marcó “no lo sé”" : "Pregunta del equipo"} · {item.status === "abierto" ? "sin respuesta" : "respondida"}
          </p>
          {item.answer && <p className="mt-2 rounded-xl bg-white px-3 py-2 text-[14px]">“{item.answer}”</p>}
          <div className="mt-3 flex gap-2">
            <Button variant="dark" className="!h-9 !px-4 !text-[13px]" disabled={pending} onClick={() => run(() => resolvePending(requestId, item.id, false))}>
              Resuelto
            </Button>
            <Button variant="soft" className="!h-9 !px-4 !text-[13px]" disabled={pending} onClick={() => run(() => resolvePending(requestId, item.id, true))}>
              Descartar
            </Button>
          </div>
          <ErrorLine error={error} />
        </div>
      </div>
    </div>
  );
}

export function NoteForm({ requestId }: { requestId: string }) {
  const [body, setBody] = useState("");
  const { pending, error, run } = useRun();
  return (
    <div className="mt-3">
      <textarea
        rows={2}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Escribe una nota"
        className="w-full resize-none rounded-xl bg-mist/70 px-3 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_1px_var(--color-line)] focus:shadow-[inset_0_0_0_2px_var(--color-action)]"
      />
      <Button
        variant="soft"
        className="mt-2 !h-9 !text-[13px]"
        disabled={pending || !body.trim()}
        onClick={() =>
          run(
            () => addNote(requestId, body),
            () => setBody(""),
          )
        }
      >
        {pending ? "Guardando…" : "Guardar nota"}
      </Button>
      <ErrorLine error={error} />
    </div>
  );
}

export function FileLink({ file }: { file: { file_name: string; mime_type: string; size_bytes: number; storage_path: string } }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await adminSignedUrl(file.storage_path);
        setBusy(false);
        if (r.ok && r.url) window.open(r.url, "_blank", "noopener");
      }}
      className="flex w-full items-center gap-3 rounded-2xl bg-mist/60 px-4 py-3 text-left transition hover:bg-mist"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white">
        {file.mime_type.startsWith("image/") ? <Icon.Camera size={18} /> : <Icon.Doc size={18} />}
      </span>
      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{file.file_name}</span>
      <span className="text-[12px] text-ink-2">{busy ? "Abriendo…" : "Abrir"}</span>
    </button>
  );
}
