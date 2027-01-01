"use client";

import React, { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { useBranches } from "@/components/providers/BranchesProvider";
import { BranchDetailCard } from "./BranchDetailCard";

/** Stores list with search + district filter, so nobody scrolls through every card. */
export function BranchesExplorer({ locale }: { locale: string }) {
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const num = (n: number) => (locale === "en" ? String(n) : n.toLocaleString("mr-IN"));
  const branches = useBranches();
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState<string | null>(null);

  // districts in the order they appear in the data, with their store count
  const districts = useMemo(() => {
    const m = new Map<string, { label: string; count: number }>();
    for (const b of branches) {
      const key = b.districtEn ?? "";
      if (!key) continue;
      const label = (locale === "en" ? key.replace(/\s*Dist\.?$/i, "") : (b.districtMr ?? key).replace(/^जि\.\s*/, "")).trim();
      const cur = m.get(key);
      if (cur) cur.count += 1;
      else m.set(key, { label, count: 1 });
    }
    return [...m.entries()].map(([key, v]) => ({ key, ...v }));
  }, [locale, branches]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return branches.filter((b) => {
      if (district && b.districtEn !== district) return false;
      if (!q) return true;
      return [b.nameMr, b.nameEn, b.villageNameMr, b.addressMr, b.addressEn, b.landmarkMr, b.landmarkEn, b.districtMr, b.districtEn]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [query, district, branches]);

  const chip = (active: boolean) =>
    `shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 text-[0.9375rem] font-semibold transition-colors ${
      active ? "bg-[#0A9AD9] text-white" : "bg-white/[0.07] text-white/80 hover:bg-white/15 hover:text-white"
    }`;

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label={L("जिल्हा निवडा", "Filter by district", "ज़िला चुनें")} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" aria-pressed={!district} onClick={() => setDistrict(null)} className={chip(!district)}>
            {L("सर्व", "All", "सभी")} <span className="opacity-70">{num(branches.length)}</span>
          </button>
          {districts.map((d) => (
            <button key={d.key} type="button" aria-pressed={district === d.key} onClick={() => setDistrict(district === d.key ? null : d.key)} className={chip(district === d.key)}>
              {d.label} <span className="opacity-70">{num(d.count)}</span>
            </button>
          ))}
        </div>
        <label className="relative block shrink-0 lg:w-72">
          <span className="sr-only">{L("दालन शोधा", "Search stores", "शाखा खोजें")}</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#6EC6F0]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={L("गाव किंवा दालन शोधा…", "Search town or store…", "शहर या शाखा खोजें…")}
            className="h-12 w-full rounded-full border border-white/15 bg-white/[0.06] pl-11 pr-12 text-base text-white placeholder:text-white/50 focus:border-[#0A9AD9] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label={L("शोध पुसा", "Clear search", "खोज साफ करें")} className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center text-white/60 hover:text-white">
              <X className="size-4" />
            </button>
          )}
        </label>
      </div>

      <p className="sr-only" aria-live="polite">{L(`${num(list.length)} दालने`, `${list.length} stores`, `${num(list.length)} शाखाएं`)}</p>

      {list.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.045] p-8 text-center">
          <p className="text-base text-white/80">{L("या नावाचे दालन सापडले नाही.", "No store matches that search.", "इस नाम की शाखा नहीं मिली।")}</p>
          <button type="button" onClick={() => { setQuery(""); setDistrict(null); }} className="mt-4 cursor-pointer rounded-full bg-white/10 px-5 text-[0.9375rem] font-semibold text-white hover:bg-white/15">
            {L("सर्व दालने दाखवा", "Show all stores", "सभी शाखाएं दिखाएं")}
          </button>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((b) => (
            <li key={b.id}>
              <BranchDetailCard branch={b} locale={locale} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
