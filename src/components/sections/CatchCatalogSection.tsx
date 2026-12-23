"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import { SPECIES_LIST } from "@/data/species";
import { Link } from "@/i18n/routing";
import { useNearestStore } from "@/components/layout/NearestStore";
import { availabilityText, priceText, type SitePricing } from "@/lib/sitePricingShared";
import { categoryLabel, cutsLine, pickLang, type FishCategory } from "@/components/sections/catch/fishLabels";
import { ArrowRight, MapPin, Search, ShieldCheck, X } from "lucide-react";

type Cat = FishCategory | "all";
const ALL_CATS: Cat[] = ["all", "sea", "river", "shellfish"];

export function CatchCatalogSection({ pricing }: { pricing: SitePricing }) {
  const t = useTranslations("catalog");
  const tFish = useTranslations("fish");
  const locale = useLocale();
  const L = (mr: string, en: string, hi: string) => pickLang(locale, mr, en, hi);
  const { findNearest, sheet } = useNearestStore();

  const [activeCategory, setActiveCategory] = useState<Cat>("all");
  const [query, setQuery] = useState("");

  const nameOf = (sp: (typeof SPECIES_LIST)[number]) =>
    locale === "mr" ? sp.nameMr : locale === "en" ? sp.nameEn : sp.nameKey ? tFish(sp.nameKey) : sp.nameMr;

  // only show category tabs that actually have fish
  const cats = ALL_CATS.filter((c) => c === "all" || SPECIES_LIST.some((sp) => sp.category === c));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SPECIES_LIST.filter((sp) => {
      if (activeCategory !== "all" && sp.category !== activeCategory) return false;
      if (!q) return true;
      const hay = [sp.nameMr, sp.nameEn, sp.marathiName, sp.scientificName, sp.slug, sp.nameKey ? tFish(sp.nameKey) : ""]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
    // tFish is stable for a locale
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory, query, locale]);

  return (
    <section id="the-catch" data-section="the-catch" className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      {/* Sticky category bar + search */}
      <div className="sticky top-[4.5rem] z-30 -mx-4 mb-8 border-b border-[#6EC6F0]/15 bg-[#071A24]/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div role="tablist" aria-label={L("मासळीचे प्रकार", "Fish categories", "मछली के प्रकार")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
            {cats.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
                    active ? "bg-[#0A9AD9] text-white shadow-[0_0_15px_rgba(10,154,217,0.45)]" : "bg-white/5 text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {categoryLabel(cat, locale)}
                </button>
              );
            })}
          </div>
          <label className="relative block md:w-72">
            <span className="sr-only">{L("मासा शोधा", "Search fish", "मछली खोजें")}</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#6EC6F0]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={L("मासा शोधा… (उदा. सुरमई)", "Search fish… (e.g. Surmai)", "मछली खोजें… (जैसे सुरमई)")}
              className="h-11 w-full rounded-full border border-[#6EC6F0]/25 bg-[#02111F]/80 pl-10 pr-10 text-base text-white placeholder:text-white/45 focus:border-[#0A9AD9] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={L("शोध पुसा", "Clear search", "खोज साफ करें")}
                className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center text-white/60 hover:text-white"
              >
                <X className="size-4" />
              </button>
            )}
          </label>
        </div>
      </div>

      {pricing.show && pricing.updatedAt && (
        <p className="mb-6 text-sm font-medium text-[#E9F7FF]/70">
          {L(`आजचे भाव ${pricing.updatedAt} वाजता अपडेट केले`, `Today's prices updated at ${pricing.updatedAt}`, `आज के भाव ${pricing.updatedAt} बजे अपडेट किए`)}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#6EC6F0]/20 bg-[#02111F]/60 p-10 text-center">
          <p className="text-base text-white/80">{L("असा मासा सापडला नाही. दुसरे नाव वापरून पहा.", "No fish found. Try another name.", "ऐसी मछली नहीं मिली। दूसरा नाम आज़माएं।")}</p>
          <button
            type="button"
            onClick={() => { setQuery(""); setActiveCategory("all"); }}
            className="mt-4 min-h-11 cursor-pointer rounded-full bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/15"
          >
            {L("सर्व मासे दाखवा", "Show all fish", "सभी मछलियां दिखाएं")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((sp) => {
            const price = priceText(pricing, sp.slug, locale);
            const avail = availabilityText(pricing, sp.slug, locale);
            const badge = sp.badgeKey ? tFish(sp.badgeKey) : null;
            const name = nameOf(sp);
            const cuts = cutsLine(sp.cuts, locale);
            return (
              <article
                key={sp.slug}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#6EC6F0]/20 bg-[#02111F]/70 backdrop-blur-md transition-colors duration-300 hover:border-[#0A9AD9]"
              >
                <Link href={`/catch/${sp.slug}`} className="relative block aspect-[16/10] w-full bg-[#063A63]/25">
                  <Image src={sp.image} alt={name} fill sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-contain p-4" />
                  <div className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
                    {avail ? (
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.8125rem] font-bold shadow ${avail.ok ? "bg-emerald-500/90 text-white" : "bg-[#05080C]/90 text-white/85"}`}>
                        <span className={`size-1.5 rounded-full ${avail.ok ? "bg-white" : "bg-red-400"}`} />
                        {avail.text}
                      </span>
                    ) : <span />}
                    {badge && (
                      <span className="rounded-full border border-[#0A9AD9]/40 bg-[#02111F]/80 px-3 py-1 text-[0.8125rem] font-semibold text-white">{badge}</span>
                    )}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <h3 className={`${locale === "en" ? "font-latin-display" : "font-marathi-display"} text-2xl font-bold text-white`}>
                    <Link href={`/catch/${sp.slug}`} className="transition-colors group-hover:text-[#6EC6F0]">{name}</Link>
                  </h3>
                  {sp.scientificName && <div className="mt-0.5 text-[0.8125rem] italic text-white/45">{sp.scientificName}</div>}

                  <div className="mt-3 text-xl font-bold text-[#6EC6F0]">{price.text}</div>

                  {sp.tasteNotesKey && (
                    <p className="mt-3 text-sm leading-relaxed text-white/75">{tFish(sp.tasteNotesKey)}</p>
                  )}
                  {sp.culinaryUseKey && (
                    <p className="mt-2 text-sm text-[#6EC6F0]/90">
                      <span className="text-white/55">{L("कशासाठी उत्तम: ", "Best for: ", "किसके लिए बढ़िया: ")}</span>
                      {tFish(sp.culinaryUseKey)}
                    </p>
                  )}
                  {cuts && (
                    <p className="mt-3 border-t border-white/10 pt-3 text-sm text-white/80">
                      <span className="text-white/55">{L("कोणते कटिंग मिळते: ", "Cuts available: ", "कौन सी कटिंग मिलती है: ")}</span>
                      {cuts}
                    </p>
                  )}

                  <div className="mt-auto flex items-center gap-2.5 pt-5">
                    <button
                      type="button"
                      onClick={findNearest}
                      className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0A9AD9] px-4 text-sm font-bold text-white transition-colors hover:bg-[#6EC6F0] hover:text-[#05080C]"
                    >
                      <MapPin className="size-4" />
                      {L("जवळचे दालन पहा", "Find nearest store", "नज़दीकी दुकान देखें")}
                    </button>
                    <Link
                      href={`/catch/${sp.slug}`}
                      aria-label={L(`${name} — माहिती`, `${name} — details`, `${name} — जानकारी`)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                    >
                      {L("माहिती", "Details", "जानकारी")}
                      <ArrowRight className="size-4 text-[#6EC6F0]" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-12 flex items-start gap-3 rounded-xl border border-[#6EC6F0]/20 bg-[#02111F]/50 p-4 text-sm text-white/75">
        <ShieldCheck className="mt-0.5 size-4 flex-shrink-0 text-[#0A9AD9]" />
        <p>{t("dailyMarketNote")}</p>
      </div>
      {sheet}
    </section>
  );
}
