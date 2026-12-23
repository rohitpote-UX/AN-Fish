"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { newOrderCount } from "@/app/admin/(panel)/shell-actions";
import { toast } from "./toast";

/** A short two-tone chime made with Web Audio — no sound file needed. */
function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.type = "sine";
      const t = ctx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.55);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch { /* audio blocked */ }
}

/** Polls for new orders every 25 s; rings, pops a toast and refreshes the page when the count goes up. */
export function OrderWatcher({ initial }: { initial: number }) {
  const router = useRouter();
  const last = useRef(initial);
  useEffect(() => {
    const tick = async () => {
      if (document.hidden) return;
      try {
        const n = await newOrderCount();
        if (n > last.current) {
          chime();
          toast(`🔔 ${n - last.current} नवीन ऑर्डर आली!`, "info");
          if ("Notification" in window && Notification.permission === "granted" && document.visibilityState !== "visible") new Notification("AN Fish World", { body: "नवीन ऑर्डर आली" });
          router.refresh();
        }
        last.current = n;
      } catch { /* offline */ }
    };
    const id = setInterval(tick, 25000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
