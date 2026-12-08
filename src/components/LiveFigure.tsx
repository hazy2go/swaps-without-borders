"use client";

import { useEffect, useRef, useState } from "react";
import { usd } from "@/lib/format";

/**
 * A readout that only moves when real data moves. On a new value it travels
 * from the last value with damped ease-out, like a needle settling, never a
 * fake ticker.
 */
export function LiveFigure({ value, className }: { value: number | null; className?: string }) {
  const [shown, setShown] = useState<number | null>(value);
  const from = useRef<number>(value ?? 0);
  useEffect(() => {
    if (value == null) return;
    const start = performance.now();
    const a = from.current;
    const dur = 1100;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      const e = 1 - Math.pow(1 - k, 4);
      setShown(a + (value - a) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className={className}>{shown == null ? "–" : usd(shown, { cents: true })}</span>;
}
