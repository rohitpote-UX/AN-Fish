"use client";

import React, { useState, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { Store, MapPin, Phone, Navigation, Map as MapIcon, ArrowRight, TrendingUp, Clock } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useBranches } from "@/components/providers/BranchesProvider";
import { isShop } from "@/lib/branchList";
import { PLACEHOLDERS } from "@/data/placeholders";
import { useNearestStore } from "@/components/layout/NearestStore";
import { MaharashtraGisMap } from "./MaharashtraGisMap";

/** Main stores shown as cards before the map (one per major town). */
const FEATURED = ["karad-hq", "satara-guruwar-peth", "sangli-vishrambag"];

const DESKTOP_QUERY = "(min-width: 1024px)";
const subscribeDesktop = (cb: () => void) => {
  const m = window.matchMedia(DESKTOP_QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** Devanagari digits for Marathi / Hindi copy. */
const deva = (n: number) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);

export function MaharashtraMapSection() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const isDeva = isMarathi || isHindi;
  const t = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);
  const { findNearest, sheet } = useNearestStore();
  const phone = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;
  const tel = (p: string) => `tel:${p.replace(/[^0-9+]/g, "")}`;

  // The big GIS map is always shown on desktop; on phones only after «नकाशा पहा».
  const isDesktop = useSyncExternalStore(subscribeDesktop, () => window.matchMedia(DESKTOP_QUERY).matches, () => false);
  const [mapOpen, setMapOpen] = useState(false);
  const showMap = isDesktop || mapOpen;

  const branches = useBranches();
  const retailCount = branches.filter(isShop).length;
  const featured = FEATURED.map((s) => branches.find((b) => b.slug === s)).filter((b): b is NonNullable<typeof b> => !!b);
  const count = isDeva ? deva(retailCount) : String(retailCount);
  const shortName = (nameMr: string, nameEn: string) =>
    (isDeva ? nameMr : nameEn).replace(/^(AN Fish World|ए एन फिश वर्ल्ड)\s*[—-]\s*/i, "");

  return (
    <section
      id="franchise-map"
      data-section="maharashtra-map"
      className="relative scroll-mt-20 overflow-x-hidden bg-[#02111F] py-10 text-white sm:py-14 lg:py-16"
      aria-labelledby="stores-title"
    >
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[600px] w-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(10,154,217,0.14)_0%,transparent_65%)] blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header + main action */}
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-marathi-display text-sm font-bold text-[#6EC6F0]">
              {t(`महाराष्ट्रात ${count} दालने`, `${count} stores across Maharashtra`, `महाराष्ट्र में ${count} शाखाएं`)}
            </p>
            <h2 id="stores-title" className="mt-1 font-marathi-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
              {t("आपल्या जवळचे दालन", "Your nearest store", "आपके पास की शाखा")}
            </h2>
            <p className="mt-2 font-marathi-body text-[15px] leading-relaxed text-white/75">
              {t(
                "दालनात या, ताजी मासोळी स्वतः निवडा — मोफत कटिंगसह. शंका असल्यास फोन करा.",
                "Visit a store and pick your fish yourself — with free cutting. Questions? Just call.",
                "शाखा पर आएं, ताजी मछली खुद चुनें — मुफ्त कटिंग के साथ। सवाल हो तो फोन करें।"
              )}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <button
              type="button"
              onClick={findNearest}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0A9AD9] px-5 py-3 font-marathi-display text-[15px] font-bold text-white shadow-[0_12px_30px_-12px_rgba(10,154,217,0.8)] transition-colors hover:bg-[#0B9DD8]"
            >
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              {t("जवळचे दालन पहा", "Nearest store", "पास की शाखा")}
            </button>
            <a
              href={tel(phone)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-5 py-3 font-marathi-display text-[15px] font-bold text-white transition-colors hover:bg-white/10"
            >
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              {t("कॉल करा", "Call", "कॉल करें")}
            </a>
          </div>
        </div>
        {sheet}

        {/* 3 main stores as cards */}
        <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4">
          {featured.map((b) => (
            <li key={b.slug} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0A9AD9]/20 text-[#6EC6F0]">
                  <Store className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-marathi-display text-base font-bold leading-snug">{shortName(b.nameMr, b.nameEn)}</h3>
                  <p className="mt-0.5 text-[14px] leading-snug text-white/70">{isDeva ? b.addressMr : b.addressEn}</p>
                  <p className="mt-1 flex items-start gap-1.5 text-[13px] leading-snug text-white/60">
                    <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    {isDeva ? b.hoursMr : b.hoursEn}
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <a
                  href={b.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2 text-[14px] font-bold hover:bg-white/15"
                >
                  <Navigation className="size-4" aria-hidden="true" />
                  {t("दिशा", "Directions", "दिशा")}
                </a>
                <a
                  href={tel(b.phone)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2 text-[14px] font-bold hover:bg-white/15"
                >
                  <Phone className="size-4" aria-hidden="true" />
                  {t("कॉल", "Call", "कॉल")}
                </a>
                <Link
                  href={`/branches/${b.slug}`}
                  className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl bg-[#0A9AD9]/25 px-2 text-[14px] font-bold text-[#BEE7FA] hover:bg-[#0A9AD9]/40"
                >
                  {t("माहिती", "Details", "जानकारी")}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>

        {/* Map: toggle on phones, always on desktop */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {!isDesktop && (
            <button
              type="button"
              onClick={() => setMapOpen((v) => !v)}
              aria-expanded={mapOpen}
              aria-controls="stores-map"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-3 font-marathi-display text-[15px] font-bold text-white hover:bg-white/10"
            >
              <MapIcon className="size-4" aria-hidden="true" />
              {mapOpen ? t("नकाशा लपवा", "Hide map", "नक्शा छिपाएं") : t("नकाशा पहा", "Show map", "नक्शा देखें")}
            </button>
          )}
          <Link
            href="/branches"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-5 py-3 font-marathi-display text-[15px] font-bold text-[#02111F] hover:bg-[#E9F7FF] sm:ml-auto"
          >
            {t(`सर्व ${count} दालने पहा`, `View all ${count} stores`, `सभी ${count} शाखाएं देखें`)}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {showMap && (
          <div id="stores-map" className="mt-5">
            <MaharashtraGisMap />
          </div>
        )}

        {/* Slim franchise strip (call only) */}
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#FBBF24]/25 bg-[#FBBF24]/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-3 font-marathi-body text-[15px] leading-snug text-white/85">
            <TrendingUp className="mt-0.5 size-5 shrink-0 text-[#FBBF24]" aria-hidden="true" />
            <span>
              <strong className="font-marathi-display text-white">{t("फ्रँचायझी संधी:", "Franchise:", "फ्रैंचाइज़ी अवसर:")}</strong>{" "}
              {t(
                "आपल्या गावात AN Fish World दालन सुरू करायचे आहे?",
                "Want to open an AN Fish World store in your town?",
                "अपने शहर में AN Fish World शाखा शुरू करना चाहते हैं?"
              )}
            </span>
          </p>
          <a
            href={tel(phone)}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#FBBF24] px-5 py-2.5 font-marathi-display text-[15px] font-bold text-[#02111F] hover:bg-[#F59E0B]"
          >
            <Phone className="size-4" aria-hidden="true" />
            {t("चौकशीसाठी कॉल करा", "Call to enquire", "पूछताछ के लिए कॉल करें")}
          </a>
        </div>
      </div>
    </section>
  );
}
