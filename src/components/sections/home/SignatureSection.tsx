"use client";

import React from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { ArrowRight, MapPin, Phone, Clock } from "lucide-react";
import { Link } from "@/i18n/routing";
import { SPECIES_LIST } from "@/data/species";
import { PLACEHOLDERS } from "@/data/placeholders";
import { useNearestStore } from "@/components/layout/NearestStore";
import { availabilityText, priceText, type SitePricing } from "@/lib/sitePricingShared";

/** How many fish to show on the home page (the rest live on /catch). */
const HOME_FISH = 8;

/**
 * Home «आजची ताजी आवक» — today's fish with live prices from the admin stock sheet.
 * Names & photos come from the species catalogue; prices/availability ONLY from `pricing`.
 * No ordering here: visit the nearest store or call.
 */
export function SignatureSection({ pricing }: { pricing: SitePricing | null }) {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const t = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);
  const { findNearest, sheet } = useNearestStore();
  const phone = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;

  const fish = SPECIES_LIST.slice(0, HOME_FISH);
  const showUpdated = !!pricing?.show && !!pricing.updatedAt;

  return (
    <section
      id="todays-catch"
      className="relative scroll-mt-20 bg-white py-10 text-[#071A24] sm:py-14 lg:py-16"
      aria-labelledby="todays-catch-title"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-marathi-display text-sm font-bold text-[#0A9AD9]">
              {t("रोज ताजी आवक", "Fresh every day", "रोज ताजी आवक")}
            </p>
            <h2 id="todays-catch-title" className="mt-1 font-marathi-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
              {t("आजचे मासे व भाव", "Today's Catch & Prices", "आज की मछली व भाव")}
            </h2>
            <p className="mt-2 max-w-xl font-marathi-body text-[15px] leading-relaxed text-[#071A24]/70">
              {t(
                "भाव मुख्य दालनाचा आजचा आहे; इतर दालनांत थोडा फरक असू शकतो.",
                "Prices are today's main-store rates; other stores may differ slightly.",
                "भाव मुख्य शाखा का आज का है; अन्य शाखाओं में थोड़ा फर्क हो सकता है।"
              )}
            </p>
          </div>
          {showUpdated && (
            <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E9F7FF] px-3 py-1.5 text-[13px] font-semibold text-[#063A63]">
              <Clock className="size-4 text-[#0A9AD9]" aria-hidden="true" />
              {t(`आज ${pricing!.updatedAt} वाजता अपडेट`, `Updated today at ${pricing!.updatedAt}`, `आज ${pricing!.updatedAt} बजे अपडेट`)}
            </p>
          )}
        </div>

        {/* Fish grid: 2 per row on phones */}
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {fish.map((f, i) => {
            const name = isMarathi || isHindi ? f.nameMr : f.nameEn;
            const price = priceText(pricing, f.slug, locale);
            const avail = availabilityText(pricing, f.slug, locale);
            return (
              <li
                key={f.slug}
                className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_12px_32px_-22px_rgba(7,26,36,0.55)] ring-1 ring-[#071A24]/8 transition-all duration-300 hover:shadow-[0_24px_44px_-24px_rgba(7,26,36,0.55)] hover:ring-[#0A9AD9]/45 motion-safe:hover:-translate-y-1"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E9F7FF]">
                  <Image
                    src={f.image}
                    alt={name}
                    fill
                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    priority={i < 2}
                    className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                  />
                  {avail && (
                    <span
                      className={`absolute left-2 top-2 rounded-full px-2.5 py-1 text-[13px] font-bold leading-none ${
                        avail.ok ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/25" : "bg-rose-50 text-rose-700 ring-1 ring-rose-600/25"
                      }`}
                    >
                      {avail.text}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between gap-1.5 p-3 sm:p-4">
                  <h3 className="font-marathi-display text-[15px] font-bold leading-snug sm:text-base">
                    {/* the whole card is the link */}
                    <Link href={`/catch/${f.slug}`} className="!min-h-0 transition-colors after:absolute after:inset-0 group-hover:text-[#0A9AD9]">
                      {name}
                    </Link>
                  </h3>
                  <p
                    className={
                      price.live
                        ? "font-marathi-display text-lg font-extrabold tabular-nums text-[#063A63]"
                        : "font-marathi-body text-[13px] font-semibold text-[#071A24]/60"
                    }
                  >
                    {price.text}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Actions: see all fish · nearest store · call */}
        <div className="mt-6 grid gap-3 sm:mt-8 sm:flex sm:flex-wrap sm:items-center">
          <Link
            href="/catch"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#063A63] px-6 py-3 font-marathi-display text-[15px] font-bold text-white transition-colors hover:bg-[#0A9AD9]"
          >
            {t("सर्व मासे पहा", "See all fish", "सभी मछलियां देखें")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <button
              type="button"
              onClick={findNearest}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#0A9AD9]/40 bg-[#E9F7FF] px-5 py-3 font-marathi-display text-[15px] font-bold text-[#063A63] transition-colors hover:border-[#0A9AD9]"
            >
              <MapPin className="size-4 shrink-0 text-[#0A9AD9]" aria-hidden="true" />
              {t("जवळचे दालन पहा", "Nearest store", "पास की शाखा")}
            </button>
            <a
              href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#071A24]/15 px-5 py-3 font-marathi-display text-[15px] font-bold text-[#071A24] transition-colors hover:border-[#0A9AD9] hover:text-[#0A9AD9]"
            >
              <Phone className="size-4 shrink-0 text-[#0A9AD9]" aria-hidden="true" />
              {t("कॉल करा", "Call", "कॉल करें")}
            </a>
          </div>
        </div>
        {sheet}
      </div>
    </section>
  );
}
