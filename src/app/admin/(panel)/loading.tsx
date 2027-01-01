"use client";

import { useTr } from "@/components/admin/Lang";
/** Skeleton shown while any admin page is loading — so slow pages never look frozen. */
export default function Loading() {
  const tr = useTr();
  return (
    <div className="mx-auto max-w-[1400px] animate-pulse space-y-5" aria-busy="true" aria-label={tr("लोड होत आहे")}>
      <div className="space-y-2"><div className="h-8 w-56 rounded-lg bg-[#172B3A]/10" /><div className="h-4 w-80 max-w-full rounded bg-[#172B3A]/8" /></div>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-white ring-1 ring-[#172B3A]/8" />)}
      </div>
      <div className="h-72 rounded-2xl bg-white ring-1 ring-[#172B3A]/8" />
    </div>
  );
}
