"use client";

import { useTr } from "@/components/admin/Lang";
import { useRef } from "react";

/** From/to date pickers that apply by themselves — no «पहा» button to press. */
export function DateRangeForm({ action, from, to, max, hidden = {} }: {
  action: string; from: string; to: string; max?: string; hidden?: Record<string, string | number>;
}) {
  const tr = useTr();
  const ref = useRef<HTMLFormElement>(null);
  const go = () => {
    const f = ref.current; if (!f) return;
    const a = (f.elements.namedItem("from") as HTMLInputElement).value, b = (f.elements.namedItem("to") as HTMLInputElement).value;
    if (a && b && a <= b) f.requestSubmit();
  };
  const cls = "h-10 min-w-0 flex-1 rounded-lg border border-[#172B3A]/15 bg-white px-2.5 text-sm font-semibold outline-none focus:border-[#0EA5A0] sm:w-[9.5rem] sm:flex-none";
  return (
    <form ref={ref} action={action} className="flex w-full items-center gap-2 md:ml-auto md:w-auto">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <input type="date" name="from" defaultValue={from} max={max} onChange={go} aria-label={tr("पासून")} className={cls} />
      <span className="text-[#7A8794]">{tr("ते")}</span>
      <input type="date" name="to" defaultValue={to} max={max} onChange={go} aria-label={tr("पर्यंत")} className={cls} />
      <button className="sr-only">{tr("पहा")}</button>
    </form>
  );
}
