"use client";

import { useEffect, useRef, useState } from "react";
import { CLIPS } from "./media";
import { Photo, useReduce } from "./photo";
import { PHOTOS, type Slot } from "./photos";
import { useMedia } from "@/components/motion/use-media";

/** Segundos de fundido entre el final del clip y su inicio. */
const FADE = 1.4;

type Conn = { saveData?: boolean; effectiveType?: string };

/**
 * Foto viva: la foto fija va debajo y, si el espacio tiene clip, un video silenciado encima.
 * El bucle no salta: dos copias del mismo clip se relevan con un fundido cruzado, así el final
 * se funde con el inicio. Solo corre a la vista. Con "reducir movimiento" o ahorro de datos se
 * queda la foto; en celular usa la versión ligera si existe, o la normal con buena conexión.
 */
export function LivePhoto({ slot, sizes = "100vw", priority = false }: { slot: Slot; sizes?: string; priority?: boolean }) {
  const clip = CLIPS[slot];
  const reduce = useReduce();
  const small = useMedia("(max-width: 767px)");
  const [net, setNet] = useState<"ok" | "slow">("ok");
  const [ready, setReady] = useState(false);
  const [lead, setLead] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const a = useRef<HTMLVideoElement>(null);
  const b = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const c = (navigator as Navigator & { connection?: Conn }).connection;
    if (c?.saveData || (c?.effectiveType && /2g|3g/.test(c.effectiveType))) queueMicrotask(() => setNet("slow"));
  }, []);

  const src = clip ? (small ? (clip.mobile ?? (net === "ok" ? clip.mp4 : undefined)) : clip.mp4) : undefined;
  const play = !!src && !reduce && net === "ok";

  useEffect(() => {
    const el = box.current;
    const va = a.current;
    const vb = b.current;
    if (!play || !el || !va || !vb) return;
    const vids = [va, vb];
    let raf = 0;
    let active = 0;
    let visible = false;
    let crossing = false;
    let timer = 0;

    const tick = () => {
      const cur = vids[active];
      const next = vids[1 - active];
      const d = cur.duration;
      if (!crossing && d && isFinite(d) && d > FADE * 2 && cur.currentTime >= d - FADE) {
        crossing = true;
        next.currentTime = 0;
        next.play().catch(() => {});
        active = 1 - active;
        setLead(active);
        timer = window.setTimeout(() => {
          cur.pause();
          crossing = false;
        }, FADE * 1000 + 150);
      }
      if (visible) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        cancelAnimationFrame(raf);
        if (visible) {
          vids[active].play().catch(() => {});
          raf = requestAnimationFrame(tick);
        } else {
          vids.forEach((v) => v.pause());
        }
      },
      { rootMargin: "80px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [play, src]);

  const pos = PHOTOS[slot].pos ?? "50% 50%";
  const layer = (i: number) => ({
    src,
    muted: true,
    playsInline: true,
    className: "photo-tone absolute inset-0 h-full w-full object-cover",
    style: { objectPosition: pos, opacity: lead === i ? 1 : 0, transition: `opacity ${FADE}s linear`, zIndex: lead === i ? 1 : 0 },
  });

  return (
    <div ref={box} className="absolute inset-0">
      <Photo slot={slot} sizes={sizes} priority={priority} />
      {play && (
        <div className="absolute inset-0 transition-opacity duration-[1200ms]" style={{ opacity: ready ? 1 : 0 }} aria-hidden>
          <video ref={a} {...layer(0)} preload="auto" onCanPlay={() => setReady(true)} />
          <video ref={b} {...layer(1)} preload="metadata" />
        </div>
      )}
    </div>
  );
}
