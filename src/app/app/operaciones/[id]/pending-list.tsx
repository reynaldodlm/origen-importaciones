"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx } from "@/components/ui";
import { answerPending } from "../../actions";

type Item = { id: string; question: string; status: string; answer: string | null };

export function PendingList({ requestId, items, writable }: { requestId: string; items: Item[]; writable: boolean }) {
  return (
    <ul className="mt-4 grid gap-3">
      {items.map((it, i) => (
        <motion.li
          key={it.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <PendingItem requestId={requestId} item={it} writable={writable} />
        </motion.li>
      ))}
    </ul>
  );
}

function PendingItem({ requestId, item, writable }: { requestId: string; item: Item; writable: boolean }) {
  const [value, setValue] = useState(item.answer ?? "");
  const [editing, setEditing] = useState(item.status === "abierto");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const open = item.status === "abierto";
  const closed = item.status === "resuelto" || item.status === "descartado";

  function send() {
    setError(null);
    start(async () => {
      const r = await answerPending(item.id, requestId, value);
      if (!r.ok) setError(r.error);
      else setEditing(false);
    });
  }

  return (
    <div
      className={cx(
        "rounded-[1.25rem] p-5 transition",
        open ? "bg-surface shadow-[0_0_0_1.5px_var(--color-pending),0_18px_36px_-24px_rgba(255,101,0,0.6)]" : "bg-surface shadow-[0_0_0_1px_var(--color-line)]",
      )}
    >
      <div className="flex items-start gap-3">
        <span className={cx("mt-1.5 size-2 shrink-0 rounded-full", open ? "bg-pending" : closed ? "bg-progress" : "bg-action")} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium">{item.question}</p>
          <AnimatePresence initial={false} mode="wait">
            {editing && writable && !closed ? (
              <motion.div key="edit" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                <textarea
                  rows={2}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="Tu respuesta"
                  className="mt-3 w-full resize-none rounded-xl bg-canvas px-4 py-3 text-[15px] outline-none shadow-[inset_0_0_0_1px_var(--color-line)] focus:shadow-[inset_0_0_0_2px_var(--color-action)]"
                />
                <div className="mt-2 flex items-center gap-3">
                  <Button onClick={send} disabled={pending || value.trim().length === 0}>
                    {pending ? "Enviando…" : "Responder"}
                  </Button>
                  {error && <span role="alert" className="text-[13px] text-pending-ink">{error}</span>}
                </div>
              </motion.div>
            ) : (
              <motion.div key="read" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {value && <p className="mt-2 rounded-xl bg-canvas px-4 py-3 text-[14px] text-ink-2">{value}</p>}
                <p className="mt-2 text-[12px] text-ink-2">
                  {closed ? "Tu asesor lo dio por resuelto." : open ? (writable ? "" : "Solo quien autoriza puede responder.") : "Respondido. Tu asesor lo revisa."}
                  {!open && !closed && writable && (
                    <button onClick={() => setEditing(true)} className="ml-2 font-medium text-action-ink hover:underline">
                      Cambiar
                    </button>
                  )}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
