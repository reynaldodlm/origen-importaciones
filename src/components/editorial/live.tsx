"use client";

import { useEffect, useRef, useState } from "react";
import { CLIPS } from "./media";
import { Photo, useReduce } from "./photo";
import type { Slot } from "./photos";
import { useMedia } from "@/components/motion/use-media";

/**
 * Foto viva: la foto fija va debajo y, si el espacio tiene clip, un video silenciado en bucle
 * aparece encima cuando ya puede reproducirse. Solo corre mientras está a la vista.
 * Con "reducir movimiento", ahorro de datos o celular sin versión ligera, se queda la foto.
 */
export function LivePhoto({ slot, sizes = "100vw", priority = false }: { slot: Slot; sizes?: string; priority?: boolean }) {
  const clip = CLIPS[slot];
  const reduce = useReduce();
  const small = useMedia("(max-width: 767px)");
  const [saveData, setSaveData] = useState(false);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (c?.saveData) queueMicrotask(() => setSaveData(true));
  }, []);

  const src = clip ? (small ? clip.mobile : clip.mp4) : undefined;
  const play = !!src && !reduce && !saveData;

  useEffect(() => {
    const el = box.current;
    const v = vid.current;
    if (!play || !el || !v) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, [play, src]);

  return (
    <div ref={box} className="absolute inset-0">
      <Photo slot={slot} sizes={sizes} priority={priority} />
      {play && (
        <video
          ref={vid}
          key={src}
          className="photo-tone absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms]"
          style={{ opacity: ready ? 1 : 0 }}
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
          onCanPlay={() => setReady(true)}
        >
          {!small && clip?.webm && <source src={clip.webm} type="video/webm" />}
          <source src={src} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
