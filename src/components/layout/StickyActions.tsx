"use client";

import React from "react";
import { useLocale } from "next-intl";
import { useScrollStore } from "@/store/scroll";
import { PLACEHOLDERS } from "@/data/placeholders";
import { Loader2, MapPin, MessageCircle, Navigation, Phone, Store, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { Link } from "@/i18n/routing";
import { BRANCHES_LIST } from "@/data/branches";
import { BRANCH_GEO } from "@/data/branchGeo";
import type { Branch } from "@/types";

type Near = { b: Branch; km: number };
const RETAIL = BRANCHES_LIST.filter((b) => b.type !== "port" && BRANCH_GEO[b.slug]);
/** straight-line distance in km */
function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function StickyActions() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const isMenuOpen = useScrollStore((state) => state.isMenuOpen);
  // the dates shop has its own checkout bar at the bottom of the screen
  const hideBar = (usePathname() || "").includes("/khajur");

  const phoneTel = PLACEHOLDERS.CONTACT_PHONE.replace(/[^0-9+]/g, "");
  const cleanWhatsApp = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || PLACEHOLDERS.WHATSAPP_NUMBER).replace(
    /[^0-9]/g,
    ""
  );

  const whatsappUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(
    isMarathi
      ? "नमस्कार AN Fish World कराड, मला आजच्या ताजी आवकमधून ऑर्डर करायची आहे."
      : isHindi
      ? "नमस्ते AN Fish World कराड, मुझे आज की ताजी आवक से ऑर्डर करना है।"
      : "Hello AN Fish World Karad, I would like to order fresh fish."
  )}`;

  const hide = isMenuOpen || hideBar;
  const [sheet, setSheet] = React.useState<"closed" | "locating" | "result" | "error">("closed");
  const [near, setNear] = React.useState<Near[]>([]);

  /** Phone's GPS → the 3 closest real stores. Nothing is stored or sent anywhere. */
  const findNearest = () => {
    setSheet("locating");
    if (!("geolocation" in navigator)) { setSheet("error"); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setNear(RETAIL.map((b) => ({ b, km: km(me, BRANCH_GEO[b.slug]) })).sort((x, y) => x.km - y.km).slice(0, 3));
        setSheet("result");
      },
      () => setSheet("error"),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  };
  const shortName = (b: Branch) => (isMarathi || isHindi ? b.nameMr : b.nameEn).replace(/^(AN Fish World|ए एन फिश वर्ल्ड)\s*[—-]\s*/i, "");
  const L = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);

  return (
    <>
    {/* ===== Phones: one thumb-reach bottom bar (Call · WhatsApp order · Stores) ===== */}
    <nav
      aria-label={L("जलद कृती", "Quick actions", "त्वरित क्रियाएं")}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#071C2C]/10 bg-white/95 px-3 pt-2 shadow-[0_-8px_24px_rgba(7,28,44,0.12)] backdrop-blur-md transition-transform duration-300 sm:hidden ${
        hide ? "translate-y-full" : "translate-y-0"
      }`}
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5">
        <a
          href={`tel:${phoneTel}`}
          aria-label={`${L("कॉल करा", "Call", "कॉल करें")} ${PLACEHOLDERS.CONTACT_PHONE}`}
          className="flex h-12 !min-h-0 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-[#E9F7FF] text-[#063A63] active:scale-95"
        >
          <Phone className="size-5" />
          <span className="text-[10px] font-bold leading-none">{L("कॉल", "Call", "कॉल")}</span>
        </a>
        <button
          type="button"
          onClick={findNearest}
          className="flex h-12 !min-h-0 items-center justify-center gap-2 rounded-2xl bg-[#0A9AD9] px-3 text-[15px] font-extrabold text-white shadow-lg shadow-[#0A9AD9]/30 active:scale-[0.98]"
        >
          <MapPin className="size-5" />
          <span className="whitespace-nowrap">{L("जवळचे दालन पहा", "Find nearest store", "नज़दीकी शाखा देखें")}</span>
        </button>
        <Link
          href="/branches"
          aria-label={L("आमची दालने", "Our stores", "हमारी शाखाएं")}
          className="flex h-12 !min-h-0 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-[#E9F7FF] text-[#063A63] active:scale-95"
        >
          <Store className="size-5" />
          <span className="text-[10px] font-bold leading-none">{L("दालने", "Stores", "शाखाएं")}</span>
        </Link>
      </div>
    </nav>

    {/* ===== Nearest-store sheet (phones) ===== */}
    {sheet !== "closed" && (
      <div className="fixed inset-0 z-[60] sm:hidden" role="dialog" aria-modal="true" aria-label={L("आपल्या जवळची दालने", "Stores near you", "आपके पास की शाखाएं")}>
        <button type="button" aria-label="Close" onClick={() => setSheet("closed")} className="absolute inset-0 cursor-default bg-black/55" />
        <div className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-[28px] bg-white px-4 pt-3 shadow-2xl" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#071C2C]/15" />
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-marathi-display text-xl font-extrabold text-[#071C2C]">{L("आपल्या जवळची दालने", "Stores near you", "आपके पास की शाखाएं")}</h2>
            <button type="button" onClick={() => setSheet("closed")} aria-label="Close" className="grid size-10 !min-h-0 place-items-center rounded-full bg-[#071C2C]/6 text-[#071C2C]"><X className="size-5" /></button>
          </div>

          {sheet === "locating" && (
            <p className="flex items-center justify-center gap-3 py-10 text-[#071C2C]/70"><Loader2 className="size-5 animate-spin text-[#0A9AD9]" />{L("तुमचे लोकेशन शोधत आहे…", "Finding your location…", "आपकी लोकेशन ढूँढ रहे हैं…")}</p>
          )}

          {sheet === "error" && (
            <div className="py-6 text-center">
              <p className="font-marathi-body text-[#071C2C]/75">{L("लोकेशन मिळाले नाही. ब्राउझरमध्ये लोकेशनला परवानगी द्या, किंवा सर्व दालनांची यादी पहा.", "Couldn't get your location. Allow location in your browser, or see the full list of stores.", "लोकेशन नहीं मिली। ब्राउज़र में अनुमति दें, या सभी शाखाओं की सूची देखें।")}</p>
              <div className="mt-4 flex flex-col gap-2.5">
                <button type="button" onClick={findNearest} className="h-12 !min-h-0 rounded-2xl bg-[#0A9AD9] font-extrabold text-white">{L("पुन्हा प्रयत्न करा", "Try again", "फिर कोशिश करें")}</button>
                <Link href="/branches" onClick={() => setSheet("closed")} className="grid h-12 !min-h-0 place-items-center rounded-2xl bg-[#E9F7FF] font-extrabold text-[#063A63]">{L("सर्व दालने पहा", "See all stores", "सभी शाखाएं देखें")}</Link>
              </div>
            </div>
          )}

          {sheet === "result" && (
            <>
              <ul className="space-y-3">
                {near.map(({ b, km: d }, i) => (
                  <li key={b.slug} className={`rounded-2xl p-4 ${i === 0 ? "bg-[#E9F7FF] ring-2 ring-[#0A9AD9]" : "bg-[#F4F7F5] ring-1 ring-[#071C2C]/8"}`}>
                    {i === 0 && <span className="mb-1.5 inline-block rounded-full bg-[#0A9AD9] px-2.5 py-0.5 text-[11px] font-extrabold text-white">{L("सर्वात जवळ", "Nearest", "सबसे नज़दीक")}</span>}
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-marathi-display text-[17px] font-extrabold leading-snug text-[#071C2C]">{shortName(b)}</p>
                      <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#063A63] ring-1 ring-[#071C2C]/10">{d < 1 ? "<1" : `~${d < 10 ? d.toFixed(1) : Math.round(d)}`} km</span>
                    </div>
                    <p className="mt-1 font-marathi-body text-[13px] leading-snug text-[#071C2C]/65">{isMarathi || isHindi ? b.addressMr : b.addressEn}</p>
                    <p className="mt-0.5 font-marathi-body text-[13px] text-[#071C2C]/55">{isMarathi || isHindi ? b.hoursMr : b.hoursEn}</p>
                    <div className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2">
                      <a href={b.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="flex h-11 !min-h-0 items-center justify-center gap-1.5 rounded-xl bg-[#0A9AD9] text-sm font-extrabold text-white"><Navigation className="size-4" />{L("रस्ता", "Directions", "रास्ता")}</a>
                      <a href={`tel:${b.phone.replace(/[^0-9+]/g, "")}`} className="flex h-11 !min-h-0 items-center justify-center gap-1.5 rounded-xl bg-white text-sm font-extrabold text-[#063A63] ring-1 ring-[#071C2C]/15"><Phone className="size-4" />{L("कॉल", "Call", "कॉल")}</a>
                      <Link href={`/branches/${b.slug}`} onClick={() => setSheet("closed")} className="grid h-11 !min-h-0 place-items-center rounded-xl bg-white px-3 text-sm font-extrabold text-[#063A63] ring-1 ring-[#071C2C]/15">{L("माहिती", "Info", "जानकारी")}</Link>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-center text-xs text-[#071C2C]/50">{L("अंतर अंदाजे (सरळ रेषेत). तुमचे लोकेशन कुठेही साठवले जात नाही.", "Distances are approximate (straight line). Your location is not stored.", "दूरी अंदाज़न (सीधी रेखा में)। आपकी लोकेशन कहीं सहेजी नहीं जाती।")}</p>
              <Link href="/branches" onClick={() => setSheet("closed")} className="mt-2 block text-center text-sm font-bold text-[#0A9AD9]">{L("सर्व दालने पहा →", "See all stores →", "सभी शाखाएं देखें →")}</Link>
            </>
          )}
        </div>
      </div>
    )}

    {/* ===== Tablet / desktop: floating buttons ===== */}
    <div
      aria-label="Quick Actions Floating Hub"
      className={`fixed bottom-5 right-4 z-40 hidden flex-col items-end gap-3 transition-all duration-300 sm:bottom-7 sm:right-6 sm:flex ${
        hide ? "opacity-0 pointer-events-none translate-y-6" : "opacity-100 translate-y-0"
      }`}
    >
      {/* 1. Floating WhatsApp Circular Button with Hover Scale (Hotel Atithi Style) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with AN Fish on WhatsApp"
        className="grid size-12 sm:size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl transition-transform duration-300 hover:scale-110 active:scale-95"
      >
        <MessageCircle className="size-6 sm:size-7 fill-current" />
      </a>

      {/* 2. Floating Call Now Pill with Pulsing Ripple Effect (Hotel Atithi Style with AN Fish Blue) */}
      <a
        href={`tel:${phoneTel}`}
        aria-label={`Call AN Fish World on ${PLACEHOLDERS.CONTACT_PHONE}`}
        className="relative flex items-center gap-3 rounded-full bg-[#0A9AD9] p-1.5 text-white shadow-xl transition-transform duration-300 hover:scale-[1.03] active:scale-95 sm:py-2.5 sm:pl-2.5 sm:pr-5 border border-white/20"
      >
        {/* Pulsing Ripple Circle */}
        <span
          aria-hidden="true"
          className="absolute left-1.5 sm:left-2.5 grid size-11 place-items-center"
        >
          <span className="absolute size-11 animate-ping rounded-full bg-[#0A9AD9]/60" />
        </span>

        {/* White Phone Icon Circle */}
        <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white text-[#0A9AD9] shadow-sm">
          <Phone className="size-5 fill-[#0A9AD9]" />
        </span>

        {/* Desktop Text Details */}
        <span className="relative hidden leading-tight sm:block text-left">
          <span
            className={`block text-[0.8rem] font-semibold text-white/90 font-marathi-display ${
              isMarathi || isHindi ? "" : "uppercase tracking-[0.12em] text-[0.68rem]"
            }`}
          >
            {isMarathi ? "कॉल करा" : isHindi ? "कॉल करें" : "Call Now"}
          </span>
          <span className="block text-[1.05rem] font-bold tracking-wide text-white">
            {PLACEHOLDERS.CONTACT_PHONE}
          </span>
        </span>
      </a>
    </div>
    </>
  );
}
