"use client";

import { useSyncExternalStore } from "react";
import { digits } from "@/data/hotels";

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 20_000);
  return () => clearInterval(id);
};
/** Minutes since midnight in India, whatever the visitor's own time zone is. */
const indiaMinutes = () => Math.floor(Date.now() / 60_000 + 330) % 1440;

/** Live open/closed line plus an hour strip for the hotel's opening times. */
export function OpenNow({ open, close, locale, strip = false }: { open: number; close: number; locale: string; strip?: boolean }) {
  const now = useSyncExternalStore<number | null>(subscribe, indiaMinutes, () => null);
  const t = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const isOpen = now !== null && now >= open * 60 && now < close * 60;
  const o = digits(open - 12, locale);
  const c = digits(close - 12, locale);
  const hours = t(`सायंकाळी ${o} ते रात्री ${c}`, `${o} pm – ${c} pm`, `शाम ${o} से रात ${c}`);
  const pos = now === null ? 0 : ((now - open * 60) / ((close - open) * 60)) * 100;

  return (
    <div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[1rem] font-bold">
        <span>{hours}</span>
        {now !== null && (
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[0.875rem] ${isOpen ? "bg-[#C9F5DA] text-[#0B4A28]" : "bg-white/15 text-white"}`}>
            <span className={`size-2 rounded-full ${isOpen ? "bg-[#12924A]" : "bg-[#FFB25E]"}`} />
            {isOpen ? t("आत्ता सुरू आहे", "Open now", "अभी खुला है") : t(`आत्ता बंद · ${o} वाजता उघडेल`, `Closed now · opens at ${o} pm`, `अभी बंद · ${o} बजे खुलेगा`)}
          </span>
        )}
      </p>
      {strip && (
        <div className="mt-5" aria-hidden="true">
          <div className="relative h-2 rounded-full bg-gradient-to-r from-[#FFD08A] via-[#F08A4B] to-[#0A5F8F]">
            {isOpen && <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-[#F08A4B]" style={{ left: `${pos}%` }} />}
          </div>
          <div className="mt-2 flex justify-between text-[0.875rem] tabular-nums text-white/75">
            {Array.from({ length: close - open + 1 }, (_, i) => <span key={i}>{digits(open - 12 + i, locale)}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}
