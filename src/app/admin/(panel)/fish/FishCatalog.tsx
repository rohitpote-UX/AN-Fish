"use client";

import { useTr } from "@/components/admin/Lang";
import { useState } from "react";
import { ImageOff, Search } from "lucide-react";
import { FishPhoto } from "./FishPhoto";

type F = { id: number; nameMr: string; nameEn: string; category: string | null; active: boolean; uploaded: boolean; image: string | null };

export function FishCatalog({ fish, cats }: { fish: F[]; cats: { slug: string; name: string }[] }) {
  const tr = useTr();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [noPhoto, setNoPhoto] = useState(false);
  const t = q.trim().toLowerCase();
  const shown = fish.filter((f) => (cat === "all" || f.category === cat) && (!noPhoto || !f.image) && (!t || f.nameMr.includes(q.trim()) || f.nameEn.toLowerCase().includes(t)));
  const missing = fish.filter((f) => f.active && !f.image).length;
  const chip = (on: boolean) => `!min-h-0 h-10 whitespace-nowrap rounded-full px-4 text-sm font-bold ${on ? "bg-[#071D2B] text-white" : "bg-white ring-1 ring-[#172B3A]/12 hover:ring-[#0EA5A0]"}`;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#7A8794]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("मासा शोधा…")} className="h-11 w-full rounded-xl border border-[#172B3A]/12 bg-white pl-10 pr-3 outline-none focus:border-[#0EA5A0]" />
        </div>
        <button onClick={() => setCat("all")} className={chip(cat === "all")}>{tr("सर्व (")}{fish.length})</button>
        {cats.map((c) => <button key={c.slug} onClick={() => setCat(c.slug)} className={chip(cat === c.slug)}>{tr(c.name)}</button>)}
        {missing > 0 && <button onClick={() => setNoPhoto((v) => !v)} className={`${chip(noPhoto)} flex items-center gap-1.5`}><ImageOff className="size-4" />{" "}{tr("फोटो नाही (")}{missing})</button>}
      </div>
      {shown.length === 0 ? <p className="rounded-2xl bg-white p-10 text-center text-[#7A8794]">{tr("या शोधात मासा नाही.")}</p> : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((f) => (
            <li key={f.id} className={`flex flex-col rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#172B3A]/8 ${f.active ? "" : "opacity-60"}`}>
              <FishPhoto fishId={f.id} name={tr(f.nameMr)} image={f.image} size="fill" rounded="rounded-xl" showRemove />
              <p className="mt-2.5 font-extrabold leading-tight">{tr(f.nameMr)}</p>
              <p className="text-xs text-[#7A8794]">{f.nameEn}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {f.category && <span className="rounded-full bg-[#0EA5A0]/10 px-2 py-0.5 text-[11px] font-bold text-[#0B7F7B]">{tr(cats.find((c) => c.slug === f.category)?.name ?? f.category)}</span>}
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${f.uploaded ? "bg-emerald-100 text-emerald-700" : f.image ? "bg-[#172B3A]/6 text-[#172B3A]/60" : "bg-amber-100 text-amber-800"}`}>{f.uploaded ? tr("आपला फोटो") : f.image ? tr("मूळ फोटो") : tr("फोटो नाही")}</span>
                {!f.active && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">{tr("लपवलेला")}</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
