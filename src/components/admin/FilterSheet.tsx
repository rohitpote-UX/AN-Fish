"use client";

import { useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

/** On phones the filters fold behind one summary button; from md up they are always visible. */
export function FilterSheet({ summary, children, className = "" }: { summary: string; children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={`rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8 print:hidden ${className}`}>
      <button
        type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex w-full !min-h-0 items-center gap-2.5 px-4 py-3 text-left md:hidden"
      >
        <SlidersHorizontal className="size-4.5 shrink-0 text-[#0EA5A0]" />
        <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{summary}</span>
        <ChevronDown className={`size-5 shrink-0 text-[#7A8794] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div className={`space-y-3 p-4 ${open ? "border-t border-[#172B3A]/8" : "hidden"} md:block`}>{children}</div>
    </section>
  );
}
