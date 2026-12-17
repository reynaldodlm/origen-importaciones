"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, type ElementType } from "react";
import { useMedia } from "./use-media";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Titular que sube palabra por palabra desde una máscara. */
export function SplitHeading({
  text,
  as: Tag = "h1",
  className,
  delay = 0,
  accent,
  onView = false,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  accent?: string;
  onView?: boolean;
}) {
  const reduce = useReducedMotion();
  const lines = text.split("\n");
  let i = 0;
  const anim = onView ? { whileInView: { y: "0%", rotate: 0 }, viewport: { once: true, margin: "-10% 0px" } } : { animate: { y: "0%", rotate: 0 } };
  return (
    <Tag className={className} aria-label={text.replace(/\n/g, " ")}>
      {lines.map((line, li) => (
        <span key={li} className="block" aria-hidden>
          {line.split(" ").map((w) => {
            const n = i++;
            const isAccent = accent && w.replace(/[.,]/g, "") === accent;
            return (
              <span key={n} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-top">
                <motion.span
                  className={`inline-block ${isAccent ? "text-accent-grad" : ""}`}
                  initial={reduce ? false : { y: "105%", rotate: 4 }}
                  {...anim}
                  transition={{ duration: 1.1, delay: delay + n * 0.055, ease: EASE }}
                >
                  {w}
                </motion.span>
                {"\u00a0"}
              </span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const o = useTransform(progress, range, [0.14, 1]);
  const b = useTransform(progress, range, [4, 0]);
  const f = useTransform(b, (v) => `blur(${v}px)`);
  return (
    <motion.span style={{ opacity: o, filter: f }} className="inline-block">
      {word}&nbsp;
    </motion.span>
  );
}

/** Párrafo que se enciende palabra por palabra al bajar. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useMedia("(prefers-reduced-motion: reduce)");
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = text.split(" ");
  if (reduce) return <p className={className}>{text}</p>;
  return (
    <p ref={ref} className={className} aria-label={text}>
      <span aria-hidden>
        {words.map((w, i) => (
          <Word key={i} word={w} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
        ))}
      </span>
    </p>
  );
}
