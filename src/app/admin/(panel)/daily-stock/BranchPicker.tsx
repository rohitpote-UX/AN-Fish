"use client";

import Link from "next/link";
import { CheckCircle2, Clock3 } from "lucide-react";
import { useTr } from "@/components/admin/Lang";

/** One button per branch, with whether today's stock is filled. Asks before leaving unsaved entries. */
export function BranchPicker({ base, current, branches }: { base: string; current: number | null; branches: { id: number; name: string; filled: number }[] }) {
  const tr = useTr();
  return (
    <nav aria-label={tr("शाखा निवडा")} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {branches.map((b) => {
        const on = b.id === current;
        return (
          <Link
            key={b.id}
            href={`${base}?branch=${b.id}`}
            scroll={false}
            aria-current={on ? "page" : undefined}
            onClick={(e) => {
              if (on) e.preventDefault();
              else if (document.querySelector('form[data-dirty="true"]') && !window.confirm(tr("या शाखेचे बदल अजून सेव्ह केलेले नाहीत. सेव्ह न करता दुसरी शाखा उघडायची?"))) e.preventDefault();
            }}
            className={`flex min-h-14 items-center justify-between gap-3 rounded-2xl px-4 py-3 transition ${on ? "bg-[#071D2B] text-white shadow-md" : "bg-white shadow-sm ring-1 ring-[#172B3A]/10 hover:ring-[#0EA5A0]"}`}
          >
            <span className="min-w-0 truncate font-extrabold">{tr(b.name)}</span>
            {b.filled > 0
              ? <span className={`flex shrink-0 items-center gap-1 text-xs font-bold ${on ? "text-[#5EEAD4]" : "text-[#15803D]"}`}><CheckCircle2 className="size-4" />{tr("भरला")}</span>
              : <span className={`flex shrink-0 items-center gap-1 text-xs font-bold ${on ? "text-amber-300" : "text-amber-700"}`}><Clock3 className="size-4" />{tr("बाकी")}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
