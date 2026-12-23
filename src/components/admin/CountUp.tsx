"use client";

import { useEffect, useState } from "react";

const RE = /^(\D*)([\d,]+(?:\.\d+)?)(.*)$/;

/** Animates the number inside a formatted value ("₹12,450", "38.5 kg", "7") counting up from 0, once per value. */
export function CountUp({ text, ms = 700 }: { text: string; ms?: number }) {
  const [anim, setAnim] = useState<string | null>(null);
  useEffect(() => {
    const m = RE.exec(text);
    if (!m || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = Number(m[2].replace(/,/g, ""));
    if (!target) return;
    const dec = (m[2].split(".")[1] ?? "").length;
    const fmt = (n: number) => m[1] + n.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3];
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      setAnim(p < 1 ? fmt(target * e) : null);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [text, ms]);
  return <>{anim ?? text}</>;
}
