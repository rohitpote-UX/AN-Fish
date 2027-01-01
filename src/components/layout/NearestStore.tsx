"use client";

import React from "react";
import { createPortal } from "react-dom";
import { useLocale } from "next-intl";
import { Loader2, Navigation, Phone, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useBranches } from "@/components/providers/BranchesProvider";
import { isShop } from "@/lib/branchList";
import type { Branch } from "@/types";

type Near = { b: Branch; km: number };
/** straight-line distance in km */
function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Call `findNearest` on click and render `sheet` anywhere in the component. */
export function useNearestStore() {
  const branches = useBranches();
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const [state, setSheet] = React.useState<"closed" | "locating" | "result" | "error">("closed");
  const [near, setNear] = React.useState<Near[]>([]);

  /** Phone's GPS → the 3 closest real stores. Nothing is stored or sent anywhere. */
  const findNearest = () => {
    setSheet("locating");
    if (!("geolocation" in navigator)) { setSheet("error"); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setNear(branches.flatMap((b) => (isShop(b) && b.lat !== undefined && b.lng !== undefined ? [{ b, km: km(me, { lat: b.lat, lng: b.lng }) }] : [])).sort((x, y) => x.km - y.km).slice(0, 3));
        setSheet("result");
      },
      () => setSheet("error"),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  };
  const shortName = (b: Branch) => (isMarathi || isHindi ? b.nameMr : b.nameEn).replace(/^(AN Fish World|ए एन फिश वर्ल्ड)\s*[—-]\s*/i, "");
  const L = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);

  // portal: parents with transform / backdrop-blur would otherwise trap the fixed overlay
  const sheet = state === "closed" ? null : createPortal(
      <div className="fixed inset-0 z-[210] sm:grid sm:place-items-center sm:p-6" role="dialog" aria-modal="true" aria-label={L("आपल्या जवळची दालने", "Stores near you", "आपके पास की शाखाएं")}>
        <button type="button" aria-label="Close" onClick={() => setSheet("closed")} className="absolute inset-0 cursor-default bg-black/55" />
        <div data-lenis-prevent className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto overscroll-contain rounded-t-[28px] bg-white px-4 pt-3 shadow-2xl sm:relative sm:w-full sm:max-w-md sm:rounded-[28px]" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#071C2C]/15 sm:invisible" />
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-marathi-display text-xl font-extrabold text-[#071C2C]">{L("आपल्या जवळची दालने", "Stores near you", "आपके पास की शाखाएं")}</h2>
            <button type="button" onClick={() => setSheet("closed")} aria-label="Close" className="grid size-10 !min-h-0 place-items-center rounded-full bg-[#071C2C]/6 text-[#071C2C]"><X className="size-5" /></button>
          </div>

          {state === "locating" && (
            <p className="flex items-center justify-center gap-3 py-10 text-[#071C2C]/70"><Loader2 className="size-5 animate-spin text-[#0A9AD9]" />{L("तुमचे लोकेशन शोधत आहे…", "Finding your location…", "आपकी लोकेशन ढूँढ रहे हैं…")}</p>
          )}

          {state === "error" && (
            <div className="py-6 text-center">
              <p className="font-marathi-body text-[#071C2C]/75">{L("लोकेशन मिळाले नाही. ब्राउझरमध्ये लोकेशनला परवानगी द्या, किंवा सर्व दालनांची यादी पहा.", "Couldn't get your location. Allow location in your browser, or see the full list of stores.", "लोकेशन नहीं मिली। ब्राउज़र में अनुमति दें, या सभी शाखाओं की सूची देखें।")}</p>
              <div className="mt-4 flex flex-col gap-2.5">
                <button type="button" onClick={findNearest} className="h-12 !min-h-0 rounded-2xl bg-[#0A9AD9] font-extrabold text-white">{L("पुन्हा प्रयत्न करा", "Try again", "फिर कोशिश करें")}</button>
                <Link href="/branches" onClick={() => setSheet("closed")} className="grid h-12 !min-h-0 place-items-center rounded-2xl bg-[#E9F7FF] font-extrabold text-[#063A63]">{L("सर्व दालने पहा", "See all stores", "सभी शाखाएं देखें")}</Link>
              </div>
            </div>
          )}

          {state === "result" && (
            <>
              <ul className="space-y-3">
                {near.map(({ b, km: d }, i) => (
                  <li key={b.slug} className={`rounded-2xl p-4 ${i === 0 ? "bg-[#E9F7FF] ring-2 ring-[#0A9AD9]" : "bg-[#F4F7F5] ring-1 ring-[#071C2C]/8"}`}>
                    {i === 0 && <span className="mb-1.5 inline-block rounded-full bg-[#0A9AD9] px-2.5 py-0.5 text-[13px] font-extrabold text-white">{L("सर्वात जवळ", "Nearest", "सबसे नज़दीक")}</span>}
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
              <p className="mt-3 text-center text-[13px] text-[#071C2C]/60">{L("अंतर अंदाजे (सरळ रेषेत). तुमचे लोकेशन कुठेही साठवले जात नाही.", "Distances are approximate (straight line). Your location is not stored.", "दूरी अंदाज़न (सीधी रेखा में)। आपकी लोकेशन कहीं सहेजी नहीं जाती।")}</p>
              <Link href="/branches" onClick={() => setSheet("closed")} className="mt-1 flex min-h-11 items-center justify-center text-sm font-bold text-[#0A9AD9]">{L("सर्व दालने पहा →", "See all stores →", "सभी शाखाएं देखें →")}</Link>
            </>
          )}
        </div>
      </div>
    ,
    document.body,
  );

  return { findNearest, sheet };
}
