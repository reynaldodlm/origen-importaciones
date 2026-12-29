"use client";

import { animate, useInView } from "motion/react";
import { useMedia } from "./use-media";
import { useEffect, useRef, useState } from "react";

const fmt = new Intl.NumberFormat("es-MX");

/** Número que cuenta hasta su valor la primera vez que se ve. */
export function CountUp({
  to,
  duration = 1.6,
  className,
  suffix = "",
  delay = 0,
}: {
  to: number;
  duration?: number;
  className?: string;
  suffix?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useMedia("(prefers-reduced-motion: reduce)");
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration, delay, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to, duration, delay, reduce]);
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">
        {fmt.format(to)}
        {suffix}
      </span>
      <span aria-hidden className="tabular">
        {fmt.format(reduce ? to : v)}
        {suffix}
      </span>
    </span>
  );
}
