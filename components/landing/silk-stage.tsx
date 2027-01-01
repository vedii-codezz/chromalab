"use client";

import { useEffect, useRef } from "react";

/**
 * Decorative canvas host. three.js is downloaded only when motion is allowed;
 * if anything fails, the server-rendered CSS layout simply stays.
 */
export function SilkStage() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    let run = 0;
    async function sync() {
      const current = ++run;
      stop?.();
      stop = undefined;
      if (motion.matches) return;
      try {
        const { startSilk } = await import("./silk");
        if (current === run) stop = startSilk(element);
      } catch {
        // No WebGL or the chunk failed to load: keep the still layout.
      }
    }
    void sync();
    motion.addEventListener("change", sync);
    return () => {
      run++;
      motion.removeEventListener("change", sync);
      stop?.();
    };
  }, []);
  return <div ref={host} className="silk-stage" aria-hidden="true" />;
}
