"use client";

import { useEffect, useRef, useState } from "react";

/** A number that counts up to its value when it first shows or changes, so progress feels earned.
    Shows the final value at once for anyone whose device asks for less motion. */
export function CountUp({ value, decimals = 0, ms = 700 }: { value: number; decimals?: number; ms?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = from.current;
    const t0 = performance.now();
    let id = 0;
    const step = (now: number) => {
      const k = still ? 1 : Math.min(1, (now - t0) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(start + (value - start) * eased);
      if (k < 1) id = requestAnimationFrame(step);
      else from.current = value;
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [value, ms]);
  return <span className="tabular-nums">{shown.toFixed(decimals)}</span>;
}
