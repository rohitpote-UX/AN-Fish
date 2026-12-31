"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useLocale } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, ChefHat, Leaf, MapPin, Phone, Sparkles, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useNearestStore } from "@/components/layout/NearestStore";
import { PLACEHOLDERS } from "@/data/placeholders";
import {
  MASALAS,
  MASALA_BADGES,
  MASALA_MAKER,
  ingredientName,
  masalaImage,
  type Masala,
  type MasalaFor,
  type MasalaKind,
  type Tri,
} from "@/data/masalas";

/** Render overlays at <body> level so page stacking contexts (header, z-10 wrappers) can't cover them. */
const noop = () => () => {};
function BodyPortal({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return mounted ? createPortal(children, document.body) : null;
}

const PHONE = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;
const deva = (v: string | number) => String(v).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);

type Filter = "all" | MasalaKind;

const KIND_LABEL: Record<Filter, Tri> = {
  all: { mr: "सर्व", en: "All", hi: "सभी" },
  curry: { mr: "करी / रस्सा", en: "Curry / Rassa", hi: "करी / रस्सा" },
  fry: { mr: "फ्राय", en: "Fry", hi: "फ्राय" },
  biryani: { mr: "बिर्याणी", en: "Biryani", hi: "बिरयानी" },
};

const FOR_LABEL: Record<MasalaFor, Tri> = {
  fish: { mr: "मासे", en: "Fish", hi: "मछली" },
  prawns: { mr: "कोळंबी", en: "Prawns", hi: "प्रॉन्स" },
  crab: { mr: "खेकडा", en: "Crab", hi: "केकड़ा" },
  bombil: { mr: "बोंबील", en: "Bombil", hi: "बोंबील" },
};

/**
 * AN Spices showcase. `variant="full"` = filter chips + full grid (catch page);
 * `variant="teaser"` = swipe row of a few packs + link to the full range (home page).
 * Visit-or-call only: no ordering, packs are sold at the stores.
 */
export function MasalaShowcase({ variant = "full" }: { variant?: "full" | "teaser" }) {
  const locale = useLocale();
  const t = (x: Tri) => (locale === "en" ? x.en : locale === "hi" ? x.hi : x.mr);
  const num = (v: string | number) => (locale === "en" ? String(v) : deva(v));
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<Masala | null>(null);
  const { findNearest, sheet } = useNearestStore();

  const list = useMemo(() => {
    if (variant === "teaser") return MASALAS.slice(0, 8);
    return filter === "all" ? MASALAS : MASALAS.filter((m) => m.kind === filter);
  }, [filter, variant]);

  const filters: Filter[] = (["all", "curry", "fry", "biryani"] as Filter[]).filter(
    (f) => f === "all" || MASALAS.some((m) => m.kind === f),
  );

  return (
    <section
      id="masale"
      data-section="masala-showcase"
      className="relative scroll-mt-24 bg-[#FFF8EF] text-[#2A1A10] py-16 sm:py-24 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(242,153,74,0.22),transparent_65%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#F2994A]/15 px-3.5 py-1.5 text-[0.875rem] font-bold text-[#B4531A]">
              <Sparkles className="h-4 w-4" />
              {t({ mr: "AN स्पाइसेस · रेडी टू कुक", en: "AN Spices · Ready to cook", hi: "AN स्पाइसेस · रेडी टू कुक" })}
            </p>
            <h2 className="mt-4 font-marathi-display text-3xl font-black leading-tight sm:text-5xl">
              {t({ mr: "ताज्या माशांसाठी आमचे खास मसाले", en: "Our Own Masalas for Fresh Seafood", hi: "ताज़ी मछली के लिए हमारे खास मसाले" })}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#2A1A10]/75 sm:text-lg">
              {t({
                mr: `मासे घेताना मसालाही सोबत न्या — कालवण, फ्राय आणि बिर्याणीसाठी ${deva(MASALAS.length)} प्रकारचे कोकमयुक्त मसाले, कराडमध्येच तयार.`,
                en: `Pick up the masala with your fish — ${MASALAS.length} kokum-based mixes for curry, fry and biryani, made right here in Karad.`,
                hi: `मछली के साथ मसाला भी ले जाइए — करी, फ्राय और बिरयानी के लिए ${deva(MASALAS.length)} तरह के कोकम युक्त मसाले, कराड में ही बने।`,
              })}
            </p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {MASALA_BADGES.map((b) => (
              <li
                key={b.en}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#2A1A10]/10 bg-white px-3.5 text-[0.875rem] font-semibold text-[#2A1A10]/80"
              >
                <Leaf className="h-4 w-4 text-emerald-600" />
                {t(b)}
              </li>
            ))}
          </ul>
        </div>

        {/* Filters */}
        {variant === "full" && (
          <div className="mt-8 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="tablist">
            {filters.map((f) => {
              const count = f === "all" ? MASALAS.length : MASALAS.filter((m) => m.kind === f).length;
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f)}
                  className={`min-h-[44px] shrink-0 rounded-full px-5 text-[0.9375rem] font-bold transition-colors ${
                    active ? "bg-[#2A1A10] text-white" : "border border-[#2A1A10]/15 bg-white text-[#2A1A10]/80 hover:border-[#2A1A10]/40"
                  }`}
                >
                  {t(KIND_LABEL[f])} <span className="opacity-60">· {num(count)}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Grid / swipe row */}
        <ul
          className={
            variant === "teaser"
              ? "mt-8 -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4"
              : "mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4"
          }
        >
          {list.map((m) => (
            <li key={m.slug} className={variant === "teaser" ? "w-[68%] shrink-0 snap-start sm:w-auto" : ""}>
              <button
                type="button"
                onClick={() => setOpen(m)}
                className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#2A1A10]/10 bg-white text-left shadow-sm transition-shadow hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0A9AD9]"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F4F1EC]">
                  <Image
                    src={masalaImage(m.slug)}
                    alt={`${m.packName} — AN Spices`}
                    fill
                    sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span
                    className="absolute left-2 top-2 rounded-full px-2.5 py-1 text-[0.8125rem] font-bold text-white"
                    style={{ backgroundColor: m.color }}
                  >
                    {t(KIND_LABEL[m.kind])}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
                  <h3 className="text-[0.9375rem] font-extrabold leading-snug sm:text-base">{t(m.name)}</h3>
                  <p className="text-[0.8125rem] text-[#2A1A10]/65">
                    {m.forWhat.map((f) => t(FOR_LABEL[f])).join(" · ")}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <span className="text-[0.9375rem] font-extrabold">
                      ₹{num(m.mrp)} <span className="text-[0.8125rem] font-semibold text-[#2A1A10]/55">· {num(m.weight)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[0.8125rem] font-bold text-[#B4531A]">
                      {t({ mr: "माहिती", en: "Details", hi: "जानकारी" })}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>

        {/* Footer row */}
        <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.9375rem] text-[#2A1A10]/70">
            {t({
              mr: "सर्व मसाले आमच्या दालनांत उपलब्ध · MRP सर्व करांसह",
              en: "Available at our stores · MRP inclusive of all taxes",
              hi: "सभी मसाले हमारी दुकानों पर उपलब्ध · MRP सभी करों सहित",
            })}
          </p>
          <div className="flex flex-wrap gap-3">
            {variant === "teaser" ? (
              <Link
                href="/catch#masale"
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#2A1A10] px-5 font-bold text-white sm:flex-none"
              >
                {t({ mr: `सर्व ${deva(MASALAS.length)} मसाले पहा`, en: `See all ${MASALAS.length} masalas`, hi: `सभी ${deva(MASALAS.length)} मसाले देखें` })}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={findNearest}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0A9AD9] px-4 font-bold sm:px-6 text-white sm:flex-none"
              >
                <MapPin className="h-4 w-4" />
                {t({ mr: "जवळचे दालन पहा", en: "Find nearest store", hi: "नज़दीकी दुकान देखें" })}
              </button>
            )}
            <a
              href={`tel:${PHONE.replace(/[^\d+]/g, "")}`}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#2A1A10]/20 bg-white px-5 font-bold sm:flex-none"
            >
              <Phone className="h-4 w-4" />
              {t({ mr: "कॉल करा", en: "Call us", hi: "कॉल करें" })}
            </a>
          </div>
        </div>
      </div>

      <BodyPortal>
        <MasalaSheet masala={open} onClose={() => setOpen(null)} onFindStore={findNearest} t={t} num={num} locale={locale} />
        {sheet}
      </BodyPortal>
    </section>
  );
}

function MasalaSheet({
  masala,
  onClose,
  onFindStore,
  t,
  num,
  locale,
}: {
  masala: Masala | null;
  onClose: () => void;
  onFindStore: () => void;
  t: (x: Tri) => string;
  num: (v: string | number) => string;
  locale: string;
}) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!masala) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [masala, onClose]);

  const steps = masala ? (locale === "en" ? masala.steps.en : locale === "hi" ? masala.steps.hi : masala.steps.mr) : [];

  return (
    <AnimatePresence>
      {masala && (
        <motion.div
          key="masala-sheet"
          className="fixed inset-0 z-[200] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            data-lenis-prevent
            aria-label={t(masala.name)}
            className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl bg-[#FFF8EF] text-[#2A1A10] shadow-2xl sm:rounded-3xl"
            initial={reduce ? { opacity: 0 } : { y: 60, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 60, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={t({ mr: "बंद करा", en: "Close", hi: "बंद करें" })}
              className="sticky top-3 z-10 float-right mr-3 mt-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid gap-6 p-5 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] sm:p-8">
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[320px] overflow-hidden rounded-2xl bg-white shadow-md">
                <Image src={masalaImage(masala.slug)} alt={masala.packName} fill sizes="320px" className="object-cover object-top" />
              </div>

              <div className="min-w-0">
                <span
                  className="inline-block rounded-full px-3 py-1 text-[0.8125rem] font-bold text-white"
                  style={{ backgroundColor: masala.color }}
                >
                  {t(KIND_LABEL[masala.kind])} · {masala.forWhat.map((f) => t(FOR_LABEL[f])).join(" / ")}
                </span>
                <h3 className="mt-3 font-marathi-display text-2xl font-black leading-tight sm:text-3xl">{t(masala.name)}</h3>
                <p className="mt-1 text-[0.875rem] text-[#2A1A10]/55">{masala.packName}</p>
                <p className="mt-3 text-[0.98rem] leading-relaxed text-[#2A1A10]/80">{t(masala.about)}</p>

                <dl className="mt-4 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-white p-3">
                    <dt className="text-[0.8125rem] text-[#2A1A10]/55">MRP</dt>
                    <dd className="text-lg font-extrabold">₹{num(masala.mrp)}</dd>
                  </div>
                  <div className="rounded-xl bg-white p-3">
                    <dt className="text-[0.8125rem] text-[#2A1A10]/55">{t({ mr: "वजन", en: "Net weight", hi: "वज़न" })}</dt>
                    <dd className="text-lg font-extrabold">{num(masala.weight)}</dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="grid gap-6 px-5 pb-6 sm:grid-cols-2 sm:px-8">
              <div>
                <h4 className="flex items-center gap-2 text-lg font-extrabold">
                  <ChefHat className="h-5 w-5 text-[#B4531A]" />
                  {t({ mr: "कसे वापरावे", en: "How to cook", hi: "कैसे इस्तेमाल करें" })}
                </h4>
                <ol className="mt-3 space-y-2.5">
                  {steps.map((s, i) => (
                    <li key={i} className="flex gap-3 text-[0.9375rem] leading-relaxed">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2A1A10] text-[0.8125rem] font-bold text-white">
                        {num(i + 1)}
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
                {masala.tip && (
                  <p className="mt-4 rounded-xl border border-[#F2994A]/40 bg-[#F2994A]/10 p-3 text-[0.9375rem]">
                    <strong>{t({ mr: "टीप: ", en: "Tip: ", hi: "टिप: " })}</strong>
                    {t(masala.tip)}
                  </p>
                )}
              </div>
              <div>
                <h4 className="flex items-center gap-2 text-lg font-extrabold">
                  <Leaf className="h-5 w-5 text-emerald-600" />
                  {t({ mr: "साहित्य", en: "Ingredients", hi: "सामग्री" })}
                </h4>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {masala.ingredients.map((k) => (
                    <li key={k} className="rounded-full border border-[#2A1A10]/10 bg-white px-3 py-1.5 text-[0.875rem]">
                      {ingredientName(k, locale)}
                    </li>
                  ))}
                </ul>
                <ul className="mt-4 space-y-1.5 text-[0.875rem] text-[#2A1A10]/70">
                  {MASALA_BADGES.slice(1, 3).map((b) => (
                    <li key={b.en} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      {t(b)}
                    </li>
                  ))}
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-600" />
                    {t({ mr: "थंड व कोरड्या जागी ठेवा", en: "Store in a cool, dry place", hi: "ठंडी व सूखी जगह रखें" })}
                  </li>
                </ul>
                <p className="mt-4 text-[0.8125rem] text-[#2A1A10]/55">
                  {t({ mr: "उत्पादक: ", en: "Made & packed by ", hi: "निर्माता: " })}
                  {MASALA_MAKER.name}, {t({ mr: "कराड", en: "Karad", hi: "कराड" })} · FSSAI {MASALA_MAKER.fssai}
                </p>
              </div>
            </div>

            <div className="sticky bottom-0 flex gap-3 border-t border-[#2A1A10]/10 bg-[#FFF8EF]/95 p-4 backdrop-blur sm:px-8">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFindStore();
                }}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0A9AD9] px-4 font-bold text-white"
              >
                <MapPin className="h-4 w-4" />
                {t({ mr: "जवळचे दालन पहा", en: "Find nearest store", hi: "नज़दीकी दुकान देखें" })}
              </button>
              <a
                href={`tel:${PHONE.replace(/[^\d+]/g, "")}`}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#2A1A10]/20 bg-white px-4 font-bold"
              >
                <Phone className="h-4 w-4" />
                {t({ mr: "कॉल करा", en: "Call us", hi: "कॉल करें" })}
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
