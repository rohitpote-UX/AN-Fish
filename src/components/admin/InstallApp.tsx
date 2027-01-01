"use client";

import { useTr } from "@/components/admin/Lang";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Registers the service worker and offers «ॲप इन्स्टॉल करा» when the browser allows it. */
export function InstallApp({ className = "" }: { className?: string }) {
  const tr = useTr();
  const [evt, setEvt] = useState<BIP | null>(null);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/admin-sw.js", { scope: "/" }).catch(() => {});
    const on = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", () => setEvt(null));
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);
  if (!evt) return null;
  return (
    <button type="button" onClick={async () => { await evt.prompt(); await evt.userChoice; setEvt(null); }}
      className={`flex !min-h-0 items-center gap-2 rounded-xl bg-[#0EA5A0] px-3 py-2.5 text-sm font-bold text-white hover:brightness-110 ${className}`}>
      <Download className="size-4" />{" "}{tr("ॲप इन्स्टॉल करा")}
    </button>
  );
}
