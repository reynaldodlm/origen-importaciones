"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { cx, fmtDate } from "@/components/ui";
import { registerAttachment, signedUrl } from "../../actions";

const ACCEPT = ".jpg,.jpeg,.png,.webp,.pdf,.xlsx,.docx,.csv";
const MAX = 20 * 1024 * 1024;

type FileRow = { id: string; file_name: string; mime_type: string; size_bytes: number; storage_path: string; created_at: string };
type Job = { key: string; file: File; progress: number; state: "subiendo" | "listo" | "error"; error?: string };

function kb(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function safeName(name: string) {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  const base = name.replace(/\.[^.]+$/, "").normalize("NFD").replace(/[^\w-]+/g, "-").slice(0, 60) || "archivo";
  return `${crypto.randomUUID()}-${base}${ext ? `.${ext}` : ""}`;
}

export function Uploader({ requestId, orgId, writable, files }: { requestId: string; orgId: string; writable: boolean; files: FileRow[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [drag, setDrag] = useState(false);

  const patch = (key: string, p: Partial<Job>) => setJobs((js) => js.map((j) => (j.key === key ? { ...j, ...p } : j)));

  async function upload(job: Job) {
    patch(job.key, { state: "subiendo", progress: 0, error: undefined });
    const supabase = supabaseBrowser();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return patch(job.key, { state: "error", error: "Tu sesión expiró. Vuelve a entrar." });

    const path = `${orgId}/${requestId}/${safeName(job.file.name)}`;
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/expedientes/${path}`;

    // XHR para mostrar el avance real de la subida.
    const ok = await new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
      xhr.setRequestHeader("x-upsert", "false");
      xhr.setRequestHeader("Content-Type", job.file.type || "application/octet-stream");
      xhr.upload.onprogress = (e) => e.lengthComputable && patch(job.key, { progress: Math.round((e.loaded / e.total) * 100) });
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = () => resolve(false);
      xhr.send(job.file);
    });
    if (!ok) return patch(job.key, { state: "error", error: "No se pudo subir. Revisa tu conexión." });

    const r = await registerAttachment({ requestId, path, name: job.file.name, mime: job.file.type, size: job.file.size });
    if (!r.ok) return patch(job.key, { state: "error", error: r.error });
    patch(job.key, { state: "listo", progress: 100 });
    router.refresh();
  }

  function add(list: FileList | null) {
    if (!list) return;
    const next: Job[] = [];
    for (const f of Array.from(list)) {
      const key = `${f.name}-${f.size}-${Date.now()}-${Math.random()}`;
      if (f.size > MAX) next.push({ key, file: f, progress: 0, state: "error", error: "Pesa más de 20 MB." });
      else next.push({ key, file: f, progress: 0, state: "subiendo" });
    }
    setJobs((js) => [...next, ...js]);
    next.filter((j) => j.state === "subiendo").forEach(upload);
  }

  async function open(path: string) {
    const r = await signedUrl(path);
    if (r.ok && r.data) window.open(r.data, "_blank", "noopener");
  }

  const visibleJobs = jobs.filter((j) => j.state !== "listo");

  return (
    <div className="mt-4 grid gap-3">
      {writable && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            add(e.dataTransfer.files);
          }}
          className={cx(
            "flex flex-col items-center justify-center rounded-[1.25rem] border-2 border-dashed px-6 py-8 text-center transition",
            drag ? "border-action bg-action/5" : "border-line bg-surface hover:border-ink-2/40",
          )}
        >
          <span className="text-[28px]">📎</span>
          <span className="mt-2 text-[15px] font-medium">Sube fotos, fichas o listas de precios</span>
          <span className="mt-1 text-[12px] text-ink-2">JPG, PNG, WEBP, PDF, Excel, Word o CSV · hasta 20 MB · solo tu equipo y tu asesor los ven</span>
        </button>
      )}
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => add(e.target.files)} />

      <AnimatePresence initial={false}>
        {visibleJobs.map((j) => (
          <motion.div
            key={j.key}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_var(--color-line)]"
          >
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium">{j.file.name}</p>
                {j.state === "error" ? (
                  <p className="text-[12px] text-pending-ink">{j.error}</p>
                ) : (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                    <motion.div className="h-full rounded-full bg-action" animate={{ width: `${j.progress}%` }} />
                  </div>
                )}
              </div>
              {j.state === "error" && j.file.size <= MAX && (
                <button onClick={() => upload(j)} className="rounded-full bg-line-2 px-3 py-1.5 text-[12px] font-medium hover:bg-line">
                  Reintentar
                </button>
              )}
              {j.state === "error" && (
                <button onClick={() => setJobs((js) => js.filter((x) => x.key !== j.key))} className="text-[12px] text-ink-2" aria-label="Quitar">
                  ✕
                </button>
              )}
              {j.state === "subiendo" && <span className="tabular text-[12px] text-ink-2">{j.progress}%</span>}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {files.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {files.map((f) => (
            <li key={f.id}>
              <button
                onClick={() => open(f.storage_path)}
                className="flex w-full items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-left shadow-[0_0_0_1px_var(--color-line)] transition hover:shadow-[0_0_0_1px_var(--color-ink-2)]"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-canvas text-[18px]">
                  {f.mime_type.startsWith("image/") ? "🖼️" : f.mime_type === "application/pdf" ? "📄" : "📊"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{f.file_name}</span>
                  <span className="block text-[12px] text-ink-2">{kb(f.size_bytes)} · {fmtDate(f.created_at)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        !writable && <p className="text-[14px] text-ink-2">Sin archivos todavía.</p>
      )}
    </div>
  );
}
