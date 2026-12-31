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
      <div className="sticky top-[4rem] z-30 mb-6 rounded-3xl border border-white/10 bg-[#0B2433]/90 p-2.5 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.8)] backdrop-blur-xl md:rounded-full">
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
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {filtered.map((sp, i) => {
            const price = priceText(pricing, sp.slug, locale);
            const avail = availabilityText(pricing, sp.slug, locale);
            const badge = sp.badgeKey ? tFish(sp.badgeKey) : null;
            const name = nameOf(sp);
            const cuts = cutsLine(sp.cuts, locale);
            return (
              <li
                key={sp.slug}
                className="group relative flex flex-col overflow-hidden rounded-2xl bg-white text-[#071A24] shadow-[0_24px_48px_-28px_rgba(0,0,0,0.9)] transition-all duration-300 hover:shadow-[0_30px_60px_-24px_rgba(10,154,217,0.55)] motion-safe:hover:-translate-y-1 sm:rounded-3xl"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E9F7FF]">
                  <Image src={sp.image} alt={name} fill priority={i < 2} sizes="(max-width: 1024px) 50vw, 33vw" className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
                  {avail && (
                    <span className={`absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold leading-none shadow sm:left-3 sm:top-3 ${avail.ok ? "bg-emerald-600 text-white" : "bg-[#071A24]/90 text-white"}`}>
                      <span className={`size-1.5 rounded-full ${avail.ok ? "bg-white" : "bg-red-400"}`} />
                      {avail.text}
                    </span>
                  )}
                  {badge && (
                    <span className="absolute right-3 top-3 hidden rounded-full bg-white/90 px-3 py-1 text-[13px] font-semibold leading-snug text-[#063A63] shadow-sm backdrop-blur sm:block">{badge}</span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-3 sm:p-5">
                  <h3 className={`${locale === "en" ? "font-latin-display" : "font-marathi-display"} text-base font-bold !leading-snug sm:text-2xl`}>
                    {/* the whole card is the link */}
                    <Link href={`/catch/${sp.slug}`} className="!min-h-0 transition-colors after:absolute after:inset-0 group-hover:text-[#0A9AD9]">{name}</Link>
                  </h3>
                  <div className={price.live ? "mt-1 text-lg font-extrabold tabular-nums text-[#063A63] sm:text-2xl" : "mt-1 text-[13px] font-semibold text-[#071A24]/60 sm:text-base"}>{price.text}</div>

                  {sp.tasteNotesKey && (
                    <p className="mt-2 hidden text-[0.9375rem] leading-relaxed text-[#071A24]/70 sm:block">{tFish(sp.tasteNotesKey)}</p>
                  )}
                  <dl className="mt-3 hidden space-y-1.5 border-t border-[#071A24]/8 pt-3 text-[0.9375rem] leading-snug sm:block">
                    {sp.culinaryUseKey && (
                      <div className="flex gap-2">
                        <dt className="shrink-0 text-[#071A24]/55">{L("कशासाठी:", "Best for:", "किसके लिए:")}</dt>
                        <dd className="font-semibold">{tFish(sp.culinaryUseKey)}</dd>
                      </div>
                    )}
                    {cuts && (
                      <div className="flex gap-2">
                        <dt className="shrink-0 text-[#071A24]/55">{L("कटिंग:", "Cuts:", "कटिंग:")}</dt>
                        <dd className="font-semibold">{cuts}</dd>
                      </div>
                    )}
                  </dl>

                  <span aria-hidden="true" className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[0.875rem] font-bold text-[#0A7FB8] sm:text-[0.9375rem]">
                    {L("माहिती पहा", "View details", "जानकारी देखें")}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* one clear "come to us" action for the whole list */}
      <div className="mt-8 flex justify-center">
        <button
          type="button"
          onClick={findNearest}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0A9AD9] px-7 text-base font-bold text-white transition-colors hover:bg-[#6EC6F0] hover:text-[#02111F]"
        >
          <MapPin className="size-5" aria-hidden="true" />
          {L("जवळचे दालन पहा", "Find nearest store", "नज़दीकी दुकान देखें")}
        </button>
      </div>

      <div className="mt-8 flex items-start gap-3 rounded-xl border border-[#6EC6F0]/20 bg-[#02111F]/50 p-4 text-sm text-white/75">
        <ShieldCheck className="mt-0.5 size-4 flex-shrink-0 text-[#0A9AD9]" />
        <p>{t("dailyMarketNote")}</p>
      </div>
      {sheet}
    </section>
  );
}
