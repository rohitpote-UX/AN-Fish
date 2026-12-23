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

function notify() {
  try {
    if ("Notification" in window && Notification.permission === "granted") new Notification("AN Fish World", { body: "नवीन ऑर्डर आली" });
  } catch { /* mobile Chrome has no page notifications: the ring and toast are enough */ }
}

/** Polls for new orders every 25 s (also while another tab or app is in front); rings, pops a toast and refreshes the page when the count goes up. */
export function OrderWatcher({ initial }: { initial: number }) {
  const router = useRouter();
  const last = useRef(initial);
  // Ask once, on the first tap (browsers only allow the question after one), for a pop-up when another window is in front.
  useEffect(() => {
    if (!("Notification" in window) || Notification.permission !== "default") return;
    const ask = () => { void Notification.requestPermission(); };
    window.addEventListener("click", ask, { once: true });
    return () => window.removeEventListener("click", ask);
  }, []);
  useEffect(() => {
    const tick = async () => {
      try {
        const n = await newOrderCount();
        if (n > last.current) {
          chime();
          toast(`🔔 ${n - last.current} नवीन ऑर्डर आली!`, "info");
          if (document.hidden) notify();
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
