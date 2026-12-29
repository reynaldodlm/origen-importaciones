"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { Button, cx } from "@/components/ui";
import { ENTRY_ICON, Flag, Icon } from "@/components/icons";
import { ENTRY_KINDS, FIELDS, TEXTILE_TYPES, clarity, type Brief, type EntryKind, type FieldKey } from "@/lib/brief";
import { decimal, limpiarBrief, tituloDe } from "@/lib/limpiar";
import { createDraft, quitarBorrador, saveDraft, submitDraft } from "../actions";
import { Cuerpo, PageHeader } from "@/components/page-header";

type Draft = {
  id: string;
  title: string;
  entry_kind: EntryKind;
  is_textile_kg: boolean;
  origin_country: "CN" | "TR" | "sin_definir";
  brief: Brief;
  unknown_fields: string[];
  status: string;
} | null;

type SaveState = "idle" | "saving" | "saved" | "error";

const STEPS = ["Qué es", "Detalles", "Números", "Revisar"] as const;

function label(key: FieldKey) {
  return FIELDS.find((f) => f.key === key)?.label ?? key;
}

export function Wizard({
  orgId,
  draft,
  initialEntry,
  initialTextile = false,
  initialOrigin = "sin_definir",
  initialBrief,
  dePortada = false,
  quitable = false,
}: {
  orgId: string;
  draft: Draft;
  initialEntry: EntryKind | null;
  initialTextile?: boolean;
  initialOrigin?: "CN" | "TR" | "sin_definir";
  initialBrief?: Brief;
  dePortada?: boolean;
  /** La base ya permite quitar un borrador (propuesta quitar_borrador). */
  quitable?: boolean;
}) {
  const router = useRouter();
  const [entry, setEntry] = useState<EntryKind | null>(initialEntry);
  const [id, setId] = useState<string | null>(draft?.id ?? null);
  const [brief, setBrief] = useState<Brief>(draft?.brief ?? initialBrief ?? {});
  const [unknown, setUnknown] = useState<string[]>(draft?.unknown_fields ?? []);
  const [textile, setTextile] = useState(draft?.is_textile_kg ?? initialTextile);
  const [origin, setOrigin] = useState<"CN" | "TR" | "sin_definir">(draft?.origin_country ?? initialOrigin);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [save, setSave] = useState<SaveState>(draft ? "saved" : "idle");
  const [error, setError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const creating = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const title = useMemo(() => tituloDe(brief.producto), [brief.producto]);

  const c = clarity(brief, unknown, textile);

  const payload = () => ({
    id: id!,
    title: title || "Solicitud sin nombre",
    brief: limpiarBrief(brief),
    unknown: unknown as never[],
    origin,
    textile,
  });

  // Autoguardado: crea el borrador en cuanto hay producto, luego guarda con pausa.
  useEffect(() => {
    if (!entry) return;
    if (!id) {
      if ((brief.producto ?? "").trim().length < 2 || creating.current) return;
      creating.current = true;
      queueMicrotask(() => setSave("saving"));
      createDraft({ org: orgId, entry, title: title || "Solicitud", textile }).then((r) => {
        creating.current = false;
        if (r.ok && r.data) {
          setId(r.data);
          window.history.replaceState(null, "", `/app/traer?id=${r.data}${dePortada ? "&portada=1" : ""}`);
        } else {
          setSave("error");
          setError(r.ok ? null : r.error);
        }
      });
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setSave("saving");
      const r = await saveDraft(payload());
      setSave(r.ok ? "saved" : "error");
      setError(r.ok ? null : r.error);
    }, 800);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brief, unknown, textile, origin, id, entry]);

  function set<K extends keyof Brief>(key: K, value: Brief[K]) {
    setBrief((b) => ({ ...b, [key]: value }));
    if (value !== undefined && value !== "") setUnknown((u) => u.filter((x) => x !== key));
  }

  function toggleUnknown(key: FieldKey) {
    setUnknown((u) => (u.includes(key) ? u.filter((x) => x !== key) : [...u, key]));
    setBrief((b) => {
      const n = { ...b };
      delete n[key];
      return n;
    });
  }

  function go(n: number) {
    setDir(n > step ? 1 : -1);
    setStep(Math.max(0, Math.min(STEPS.length - 1, n)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submit() {
    if (!id) return;
    // El envío ya guarda lo último: un autoguardado pendiente llegaría tarde y mostraría un error falso.
    if (timer.current) clearTimeout(timer.current);
    setError(null);
    startSubmit(async () => {
      const r = await submitDraft(payload());
      if (!r.ok) {
        setError(r.error);
        return;
      }
      router.push(`/app/operaciones/${id}?enviada=1`);
    });
  }

  if (!entry) {
    return (
      <>
        <PageHeader label="Cotizar · China y Turquía a México" title="¿Cómo quieres" accent="empezar?">
          <p className="mt-5 max-w-[520px] text-[15px] leading-relaxed text-ink-2">
            Elige lo que más se parece a tu caso. Lo que no sepas lo marcas como &ldquo;no lo sé&rdquo; y lo resolvemos contigo.
          </p>
        </PageHeader>
        <Cuerpo>
          <div className="grid gap-3 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="card grid content-start gap-2 p-3 sm:p-4">
              {ENTRY_KINDS.map((k, i) => {
                const I = Icon[ENTRY_ICON[k.id] ?? "Spark"];
                return (
                  <motion.button
                    key={k.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.07, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => setEntry(k.id)}
                    className="group relative flex w-full items-center gap-4 rounded-[20px] bg-[#ECE8DA] px-4 py-4 text-left transition duration-300 hover:bg-ink hover:text-white sm:gap-5 sm:px-5 sm:py-5"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-white text-ink transition duration-300 group-hover:bg-action group-hover:text-white">
                      <I size={24} />
                    </span>
                    <span className="flex-1">
                      <span className="block text-[18px] font-semibold tracking-[-0.015em] sm:text-[20px]">{k.title}</span>
                      <span className="block text-[14px] text-ink-2 transition-colors group-hover:text-white/60">{k.hint}</span>
                    </span>
                    <Icon.Arrow size={18} className="shrink-0 opacity-40 transition duration-300 group-hover:translate-x-1 group-hover:opacity-100" />
                  </motion.button>
                );
              })}
            </div>
            <div className="card relative min-h-[260px] overflow-hidden">
              <Image src="/visuales/v2/05-muestra-kraft.webp" alt="" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(to_top,rgba(11,12,14,0.85),transparent)]" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
                <p className="cond text-[30px] leading-[1] sm:text-[38px]">Desde un termo hasta un contenedor de ropa por kilo</p>
                <p className="mt-3 text-[11px] text-white/55">Imagen ilustrativa</p>
              </div>
            </div>
          </div>
        </Cuerpo>
      </>
    );
  }

  const kind = ENTRY_KINDS.find((k) => k.id === entry)!;

  const KindIcon = Icon[ENTRY_ICON[kind.id] ?? "Spark"];
  return (
    <>
      <PageHeader
        compact
        mundo="franja"
        label={
          <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <KindIcon size={15} /> Cotizar · Paso {step + 1} de {STEPS.length}
            </span>
            <span className="inline-flex items-center rounded-full bg-white px-3 py-1">
              <SaveBadge state={save} />
            </span>
          </span>
        }
        title={kind.title}
      >
        <div className="mt-5 grid max-w-[640px] grid-cols-4 gap-1.5">
          {STEPS.map((st, i) => (
            <button key={st} onClick={() => go(i)} className="text-left" aria-current={i === step ? "step" : undefined}>
              <span className="relative block h-[3px] overflow-hidden rounded-full bg-ink/12">
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-full bg-action"
                  initial={false}
                  animate={{ width: i < step ? "100%" : i === step ? "50%" : "0%" }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                />
              </span>
              <span className={cx("mt-2 block text-[12px] font-semibold", i === step ? "text-ink" : "text-ink-2")}>{st}</span>
            </button>
          ))}
        </div>
      </PageHeader>

      <Cuerpo>
        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
          <div className="card min-w-0 p-5 sm:p-8">
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={step}
                custom={dir}
                initial={{ opacity: 0, x: dir * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -24 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              >
                {step === 0 && (
                  <section className="grid gap-6">
                    <h2 className="cond text-[34px] leading-[1.02] sm:text-[52px]">¿Qué quieres traer?</h2>
                    {dePortada && step === 0 && (
                      <p className="flex items-start gap-3 rounded-2xl bg-[#F3F1E4] px-4 py-3 text-[15px] leading-snug text-ink">
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-action" aria-hidden />
                        <span>
                          Ya pusimos lo que contestaste en la portada
                          {origin !== "sin_definir" ? `, desde ${origin === "CN" ? "China" : "Turquía"}` : ""}
                          {brief.destino ? ` hasta ${brief.destino}` : ""}. Cámbialo si quieres y sigue.
                        </span>
                      </p>
                    )}
                    <label className="block">
                      <span className="sr-only">Producto</span>
                      <textarea
                        autoFocus
                        rows={4}
                        value={brief.producto ?? ""}
                        onChange={(e) => set("producto", e.target.value)}
                        placeholder="Ej. Termos de acero inoxidable de 500 ml con tapa de bambú, para vender en mi tienda."
                        className="w-full resize-none rounded-[1.25rem] bg-surface p-5 text-[17px] leading-relaxed shadow-[inset_0_0_0_1px_var(--color-line)] outline-none transition placeholder:text-ink-2/60 field"
                      />
                      <span className="mt-2 block text-[13px] text-ink-2">Con tus palabras. Entre más detalle, mejor, pero no es obligatorio.</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => setTextile((t) => !t)}
                      className={cx(
                        "flex items-center gap-4 rounded-[1.25rem] p-4 text-left transition",
                        textile ? "bg-navy text-white" : "bg-surface shadow-[inset_0_0_0_1px_var(--color-line)]",
                      )}
                      aria-pressed={textile}
                    >
                      <span
                        className={cx(
                          "grid size-11 shrink-0 place-items-center rounded-2xl transition",
                          textile ? "bg-white/10" : "bg-canvas shadow-[0_0_0_1px_var(--color-line)]",
                        )}
                      >
                        <Icon.Bale size={22} />
                      </span>
                      <span className="flex-1">
                        <span className="block text-[15px] font-semibold">Es ropa por kilogramo</span>
                        <span className={cx("block text-[13px]", textile ? "text-white/60" : "text-ink-2")}>Pacas o lotes que se compran por peso.</span>
                      </span>
                      <span className={cx("relative h-7 w-12 rounded-full transition", textile ? "bg-progress" : "bg-line")}>
                        <motion.span layout className={cx("absolute top-1 size-5 rounded-full bg-white shadow", textile ? "right-1" : "left-1")} />
                      </span>
                    </button>

                    <TextField
                      k="referencia"
                      value={brief.referencia}
                      onChange={(v) => set("referencia", v)}
                      unknown={unknown.includes("referencia")}
                      onUnknown={() => toggleUnknown("referencia")}
                      placeholder="https://…"
                      hint="Un enlace de la tienda o de una foto. Las fotos las puedes subir después de mandarla."
                    />
                  </section>
                )}

                {step === 1 && (
                  <section className="grid gap-6">
                    <h2 className="cond text-[34px] leading-[1.02] sm:text-[52px]">Cuéntanos un poco más</h2>
                    <ChipField
                      k="uso"
                      value={brief.uso}
                      options={[
                        { id: "reventa", label: "Para vender" },
                        { id: "uso_propio", label: "Para mi negocio" },
                        { id: "marca_propia", label: "Con mi marca" },
                      ]}
                      onChange={(v) => set("uso", v as Brief["uso"])}
                      unknown={unknown.includes("uso")}
                      onUnknown={() => toggleUnknown("uso")}
                    />
                    <TextField
                      k="cantidad"
                      value={brief.cantidad}
                      onChange={(v) => set("cantidad", v)}
                      unknown={unknown.includes("cantidad")}
                      onUnknown={() => toggleUnknown("cantidad")}
                      placeholder="Ej. 2,000 piezas, o un contenedor"
                    />
                    <TextField
                      k="especificaciones"
                      multiline
                      value={brief.especificaciones}
                      onChange={(v) => set("especificaciones", v)}
                      unknown={unknown.includes("especificaciones")}
                      onUnknown={() => toggleUnknown("especificaciones")}
                      placeholder="Material, medidas, colores, empaque…"
                    />
                    <TextField
                      k="normas"
                      value={brief.normas}
                      onChange={(v) => set("normas", v)}
                      unknown={unknown.includes("normas")}
                      onUnknown={() => toggleUnknown("normas")}
                      placeholder="Ej. NOM de etiquetado"
                      hint="Solo si sabes de alguna norma o etiqueta que deba cumplir."
                    />
                    {textile && (
                      <div className="grid gap-6 rounded-[1.5rem] bg-navy p-5 text-white sm:p-6">
                        <p className="flex items-center gap-2 text-[13px] font-semibold text-white/60">
                          <Icon.Bale size={16} /> Lote por kilo
                        </p>
                        <ChipField
                          dark
                          k="textil_tipo"
                          value={brief.textil_tipo}
                          options={TEXTILE_TYPES.map((t) => ({ id: t.id, label: t.label }))}
                          onChange={(v) => set("textil_tipo", v as Brief["textil_tipo"])}
                          unknown={unknown.includes("textil_tipo")}
                          onUnknown={() => toggleUnknown("textil_tipo")}
                        />
                        <TextField
                          dark
                          k="textil_kg"
                          inputMode="decimal"
                          value={brief.textil_kg}
                          onChange={(v) => set("textil_kg", decimal(v, 7, 3))}
                          unknown={unknown.includes("textil_kg")}
                          onUnknown={() => toggleUnknown("textil_kg")}
                          placeholder="Kilos por envío, ej. 1200"
                          suffix="kg"
                        />
                        <TextField
                          dark
                          k="textil_calidad"
                          value={brief.textil_calidad}
                          onChange={(v) => set("textil_calidad", v)}
                          unknown={unknown.includes("textil_calidad")}
                          onUnknown={() => toggleUnknown("textil_calidad")}
                          placeholder="Grado, temporada, mezcla de tallas…"
                        />
                      </div>
                    )}
                  </section>
                )}

                {step === 2 && (
                  <section className="grid gap-6">
                    <h2 className="cond text-[34px] leading-[1.02] sm:text-[52px]">Números y fechas</h2>
                    <MoneyField
                      value={brief.precio_objetivo}
                      onChange={(v) => set("precio_objetivo", v)}
                      unknown={unknown.includes("precio_objetivo")}
                      onUnknown={() => toggleUnknown("precio_objetivo")}
                      perKg={textile}
                    />
                    <TextField
                      k="fecha_deseada"
                      type="date"
                      value={brief.fecha_deseada}
                      onChange={(v) => set("fecha_deseada", v || undefined)}
                      unknown={unknown.includes("fecha_deseada")}
                      onUnknown={() => toggleUnknown("fecha_deseada")}
                    />
                    <TextField
                      k="destino"
                      value={brief.destino}
                      onChange={(v) => set("destino", v)}
                      unknown={unknown.includes("destino")}
                      onUnknown={() => toggleUnknown("destino")}
                      placeholder="Ej. Guadalajara, Jalisco"
                    />
                    <div>
                      <p className="text-[14px] font-medium">¿De dónde prefieres traerlo?</p>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {(
                          [
                            ["CN", "CN", "China"],
                            ["TR", "TR", "Turquía"],
                            ["sin_definir", "", "Que me recomienden"],
                          ] as const
                        ).map(([v, f, l]) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setOrigin(v)}
                            aria-pressed={origin === v}
                            className={cx(
                              "rounded-2xl p-3 text-center text-[13px] font-medium transition",
                              origin === v ? "bg-ink text-white shadow-[0_0_0_2px_var(--color-ink)]" : "bg-surface shadow-[inset_0_0_0_1px_var(--color-line)]",
                            )}
                          >
                            <span className="mb-1.5 flex h-7 items-center justify-center">{f ? <Flag c={f} size={22} /> : <Icon.Pin size={22} />}</span>
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {step === 3 && (
                  <section className="grid gap-5">
                    <h2 className="cond text-[34px] leading-[1.02] sm:text-[52px]">Así lo entendimos</h2>
                    <div className="rounded-[22px] bg-mist/60 p-5 sm:p-6">
                      <p className="text-[18px] font-semibold">{title || "Aún sin producto"}</p>
                      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                        {c.answered
                          .filter((k) => k !== "producto")
                          .map((k) => (
                            <div key={k} className="rounded-xl bg-white px-3 py-2.5">
                              <dt className="text-[12px] text-ink-2">{label(k)}</dt>
                              <dd className="text-[14px] font-medium break-words">{display(brief, k)}</dd>
                            </div>
                          ))}
                        <div className="rounded-xl bg-white px-3 py-2.5">
                          <dt className="text-[12px] text-ink-2">Desde dónde</dt>
                          <dd className="flex items-center gap-2 text-[14px] font-medium">
                            {origin === "CN" || origin === "TR" ? <Flag c={origin} size={16} /> : null}
                            {origin === "CN" ? "China" : origin === "TR" ? "Turquía" : "Que me recomienden"}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    {c.unknown.length > 0 && (
                      <div className="rounded-[1.5rem] bg-review/20 p-5">
                        <p className="text-[14px] font-semibold text-review-ink">Tu asesor lo resolverá contigo</p>
                        <ul className="mt-2 flex flex-wrap gap-2">
                          {c.unknown.map((k) => (
                            <li key={k} className="rounded-full bg-white/70 px-3 py-1 text-[13px]">
                              {label(k)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {c.missing.length > 0 && (
                      <p className="text-[13px] text-ink-2">
                        Sin contestar: {c.missing.map(label).join(", ")}. Puedes enviarla así; tu asesor te preguntará si hace falta.
                      </p>
                    )}
                  </section>
                )}
              </motion.div>
            </AnimatePresence>

            {error && (
              <p role="alert" className="mt-6 rounded-xl bg-pending/12 px-4 py-3 text-[14px] text-pending-ink">
                {error}
              </p>
            )}

            <div className="sticky bottom-3 z-20 -mx-3 mt-8 flex items-center justify-between gap-3 rounded-[22px] bg-white/85 p-3 shadow-[0_0_0_1px_rgba(16,17,20,0.06),0_18px_40px_-24px_rgba(3,13,28,0.45)] backdrop-blur-xl lg:bottom-6">
              <Button variant="soft" onClick={() => (step === 0 ? setEntry(null) : go(step - 1))} disabled={submitting}>
                ← Atrás
              </Button>
              {step < STEPS.length - 1 ? (
                <Button onClick={() => go(step + 1)} disabled={step === 0 && !c.canSubmit}>
                  Seguir →
                </Button>
              ) : (
                <Button onClick={submit} disabled={!c.canSubmit || !id || submitting || save === "saving"}>
                  {submitting ? "Enviando…" : "Enviar a mi asesor"}
                </Button>
              )}
            </div>
            {quitable && id && <QuitarBorrador id={id} />}
          </div>

          <aside className="hidden lg:block">
            <div className="card sticky top-24 p-6">
              <ClarityRing percent={c.percent} />
              <p className="mt-4 text-[13px] leading-relaxed text-ink-2">
                Claridad del encargo. Sube con cada dato que conoces. “No lo sé” no resta: se vuelve pregunta para tu asesor.
              </p>
              <ul className="mt-4 grid gap-1.5 text-[13px]">
                {FIELDS.filter((f) => textile || !f.textileOnly).map((f) => {
                  const st = c.answered.includes(f.key) ? "ok" : c.unknown.includes(f.key) ? "q" : "none";
                  return (
                    <li key={f.key} className="flex items-center gap-2">
                      <span className={cx("size-2 rounded-full", st === "ok" ? "bg-progress" : st === "q" ? "bg-review" : "bg-line")} />
                      <span className={st === "none" ? "text-ink-2" : ""}>{f.label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </Cuerpo>
    </>
  );
}

function display(b: Brief, k: FieldKey): string {
  const v = b[k];
  if (!v) return "";
  if (k === "precio_objetivo" && typeof v === "object") return `${v.monto} ${v.moneda}`;
  if (k === "uso")
    return ({ reventa: "Para vender", uso_propio: "Para mi negocio", marca_propia: "Con mi marca" } as Record<string, string>)[v as string] ?? String(v);
  if (k === "textil_tipo") return TEXTILE_TYPES.find((t) => t.id === v)?.label ?? String(v);
  if (k === "textil_kg") return `${v} kg`;
  return String(v);
}

function SaveBadge({ state }: { state: SaveState }) {
  const map = {
    idle: { t: "Se guarda solo", c: "text-ink-2" },
    saving: { t: "Guardando…", c: "text-ink-2" },
    saved: { t: "Guardado", c: "text-progress-ink" },
    error: { t: "No se guardó", c: "text-pending-ink" },
  }[state];
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-[12px] font-medium", map.c)} aria-live="polite">
      <span
        className={cx(
          "size-1.5 rounded-full",
          state === "saved" ? "bg-progress" : state === "error" ? "bg-pending" : "bg-ink-2/40",
          state === "saving" && "animate-pulse",
        )}
      />
      {map.t}
    </span>
  );
}

function UnknownChip({ on, onClick, dark }: { on: boolean; onClick: () => void; dark?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cx(
        "shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition",
        on ? "bg-review text-ink" : dark ? "bg-white/10 text-white/70 hover:text-white" : "bg-line-2 text-ink-2 hover:text-ink",
      )}
    >
      {on ? (
        <span className="inline-flex items-center gap-1">
          <Icon.Check size={12} /> No lo sé
        </span>
      ) : (
        "No lo sé"
      )}
    </button>
  );
}

function FieldHead({ k, unknown, onUnknown, dark }: { k: FieldKey; unknown: boolean; onUnknown: () => void; dark?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={cx("text-[14px] font-medium", dark && "text-white")}>{label(k)}</span>
      <UnknownChip on={unknown} onClick={onUnknown} dark={dark} />
    </div>
  );
}

const inputCls = (dark?: boolean) =>
  cx(
    "mt-2 w-full rounded-xl px-4 text-[16px] outline-none transition",
    !dark && "field",
    dark
      ? "bg-white/10 text-white placeholder:text-white/40 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] focus:shadow-[inset_0_0_0_2px_#fff]"
      : "bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] placeholder:text-ink-2/60 focus:shadow-[inset_0_0_0_2px_var(--color-action)]",
  );

function TextField({
  k,
  value,
  onChange,
  unknown,
  onUnknown,
  placeholder,
  multiline,
  type = "text",
  dark,
  inputMode,
  suffix,
  hint,
}: {
  k: FieldKey;
  value?: string;
  onChange: (v: string) => void;
  unknown: boolean;
  onUnknown: () => void;
  placeholder?: string;
  multiline?: boolean;
  type?: string;
  dark?: boolean;
  inputMode?: "decimal";
  suffix?: string;
  hint?: string;
}) {
  return (
    <div>
      <FieldHead k={k} unknown={unknown} onUnknown={onUnknown} dark={dark} />
      {unknown ? (
        <p className={cx("mt-2 rounded-xl px-4 py-3 text-[14px]", dark ? "bg-white/5 text-white/60" : "bg-review/15 text-review-ink")}>
          Lo vemos con tu asesor.
        </p>
      ) : multiline ? (
        <textarea
          rows={3}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cx(inputCls(dark), "resize-none py-3")}
        />
      ) : (
        <div className="relative">
          <input
            type={type}
            inputMode={inputMode}
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={cx(inputCls(dark), "h-12", suffix && "pr-12")}
          />
          {suffix && (
            <span className={cx("pointer-events-none absolute right-4 top-1/2 mt-1 -translate-y-1/2 text-[14px]", dark ? "text-white/50" : "text-ink-2")}>
              {suffix}
            </span>
          )}
        </div>
      )}
      {hint && !unknown && <p className={cx("mt-2 text-[13px] leading-snug", dark ? "text-white/55" : "text-ink-2")}>{hint}</p>}
    </div>
  );
}

function ChipField({
  k,
  value,
  options,
  onChange,
  unknown,
  onUnknown,
  dark,
}: {
  k: FieldKey;
  value?: string;
  options: { id: string; label: string }[];
  onChange: (v: string) => void;
  unknown: boolean;
  onUnknown: () => void;
  dark?: boolean;
}) {
  return (
    <div>
      <FieldHead k={k} unknown={unknown} onUnknown={onUnknown} dark={dark} />
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.id && !unknown;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onChange(o.id)}
              aria-pressed={on}
              className={cx(
                "h-10 rounded-full px-4 text-[14px] font-medium transition",
                on
                  ? dark
                    ? "bg-white text-navy"
                    : "bg-ink text-white"
                  : dark
                    ? "bg-white/10 text-white/80 hover:bg-white/15"
                    : "bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-ink-2)]",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MoneyField({
  value,
  onChange,
  unknown,
  onUnknown,
  perKg,
}: {
  value?: { monto: string; moneda: "MXN" | "USD" };
  onChange: (v: { monto: string; moneda: "MXN" | "USD" } | undefined) => void;
  unknown: boolean;
  onUnknown: () => void;
  perKg: boolean;
}) {
  const moneda = value?.moneda ?? "MXN";
  return (
    <div>
      <FieldHead k="precio_objetivo" unknown={unknown} onUnknown={onUnknown} />
      {unknown ? (
        <p className="mt-2 rounded-xl bg-review/15 px-4 py-3 text-[14px] text-review-ink">Lo vemos con tu asesor.</p>
      ) : (
        <div className="mt-2 flex gap-2">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[16px] text-ink-2">$</span>
            <input
              inputMode="decimal"
              value={value?.monto ?? ""}
              onChange={(e) => {
                onChange({ monto: decimal(e.target.value, 9, 2), moneda });
              }}
              placeholder={perKg ? "Por kilo" : "Por pieza"}
              className="h-12 w-full rounded-xl bg-surface pl-8 pr-4 text-[16px] tabular shadow-[inset_0_0_0_1px_var(--color-line)] outline-none field"
            />
          </div>
          <div className="grid grid-cols-2 rounded-xl bg-line-2 p-1">
            {(["MXN", "USD"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChange({ monto: value?.monto ?? "", moneda: m })}
                aria-pressed={moneda === m}
                className={cx("rounded-lg px-3 text-[13px] font-semibold", moneda === m ? "bg-surface shadow" : "text-ink-2")}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="mt-1.5 text-[12px] text-ink-2">{perKg ? "Precio por kilo" : "Precio por pieza"} que te gustaría pagar, o al que compras hoy.</p>
    </div>
  );
}

function ClarityRing({ percent }: { percent: number }) {
  const r = 42;
  const C = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 100 100" className="size-24 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line)" strokeWidth="8" />
        <motion.circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="url(#cg)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={C}
          animate={{ strokeDashoffset: C - (C * percent) / 100 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        />
        <defs>
          <linearGradient id="cg" x1="0" x2="1">
            <stop offset="0" stopColor="#E2571B" />
            <stop offset="1" stopColor="#00E676" />
          </linearGradient>
        </defs>
      </svg>
      <div>
        <p className="tabular text-[34px] font-semibold tracking-[-0.03em]">{percent}%</p>
        <p className="text-[12px] text-ink-2">claridad</p>
      </div>
    </div>
  );
}

/** Quitar un borrador repetido: pide confirmación y no borra nada (queda en el historial como cancelado). */
function QuitarBorrador({ id }: { id: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [quitando, setQuitando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="mt-5 px-2 text-center">
      {!abierto ? (
        <button type="button" onClick={() => setAbierto(true)} className="text-[13px] font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline">
          ¿Lo tienes repetido? Quitar este borrador
        </button>
      ) : (
        <div className="mx-auto max-w-[420px] rounded-[18px] bg-white p-4 text-left shadow-[0_0_0_1px_var(--color-line)]">
          <p className="text-[14px] font-semibold">¿Quitar este borrador?</p>
          <p className="mt-1 text-[13px] leading-snug text-ink-2">Deja de verse en tus solicitudes. Tu asesor no lo recibe porque no lo mandaste.</p>
          {error && (
            <p role="alert" className="mt-2 text-[13px] text-pending-ink">
              {error}
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <Button
              variant="soft"
              disabled={quitando}
              onClick={async () => {
                setQuitando(true);
                const r = await quitarBorrador(id);
                if (r.ok) router.push("/app");
                else {
                  setError(r.error);
                  setQuitando(false);
                }
              }}
            >
              {quitando ? "Quitando…" : "Sí, quitarlo"}
            </Button>
            <Button variant="soft" onClick={() => setAbierto(false)} disabled={quitando}>
              Dejarlo
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
