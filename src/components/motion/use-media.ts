"use client";

import { useSyncExternalStore } from "react";

/** Lee una media query y se actualiza si cambia. En el servidor responde `false`. */
export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
