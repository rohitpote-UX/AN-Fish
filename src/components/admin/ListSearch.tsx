"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";

/**
 * Instant search for server-rendered lists. Every searchable row/card carries `data-s="<text>"`
 * and lives inside the element with id=`target`. Typing hides the rows that do not match.
 */
export function ListSearch({ target, placeholder = "शोधा…" }: { target: string; placeholder?: string }) {
  const [v, setV] = useState("");
  const [none, setNone] = useState(false);
  const run = (val: string) => {
    setV(val);
    const root = document.getElementById(target);
    if (!root) return;
    const q = val.trim().toLowerCase();
    let shown = 0;
    root.querySelectorAll<HTMLElement>("[data-s]").forEach((el) => {
      const hit = !q || (el.dataset.s ?? "").toLowerCase().includes(q);
      el.style.display = hit ? "" : "none";
      if (hit) shown++;
    });
    setNone(!!q && shown === 0);
  };
  return (
    <div className="print:hidden">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#7A8794]" />
        <input
          value={v} onChange={(e) => run(e.target.value)} placeholder={placeholder} aria-label={placeholder}
          className="h-11 w-full rounded-xl border border-[#172B3A]/15 bg-white pl-10 pr-10 text-sm font-semibold outline-none focus:border-[#0EA5A0] sm:max-w-sm"
        />
        {v && <button type="button" onClick={() => run("")} aria-label="पुसा" className="absolute right-1.5 top-1/2 grid size-8 !min-h-0 -translate-y-1/2 place-items-center rounded-lg text-[#7A8794] hover:bg-[#172B3A]/5"><X className="size-4" /></button>}
      </div>
      {none && <p className="mt-2 text-sm font-semibold text-[#7A8794]">«{v}» साठी काही सापडले नाही.</p>}
    </div>
  );
}
