"use client";

import React from "react";
import { useLocale } from "next-intl";
import { useScrollStore } from "@/store/scroll";
import { PLACEHOLDERS } from "@/data/placeholders";
import { MapPin, Phone, Store } from "lucide-react";
import { usePathname } from "next/navigation";
import { Link } from "@/i18n/routing";
import { useNearestStore } from "./NearestStore";

export function StickyActions() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const isMenuOpen = useScrollStore((state) => state.isMenuOpen);
  const path = usePathname() || "";
  // the dates shop has its own checkout bar, and each hotel page its own call bar
  const hideBar = path.includes("/khajur") || path.includes("/hotels/");

  const phoneTel = PLACEHOLDERS.CONTACT_PHONE.replace(/[^0-9+]/g, "");
  const hide = isMenuOpen || hideBar;
  const { findNearest, sheet: nearestSheet } = useNearestStore();
  const L = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);

  return (
    <>
    {/* ===== Phones: one thumb-reach bottom bar (Call · Nearest store · Stores) ===== */}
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
          className="flex h-12 !min-h-0 w-16 flex-col items-center justify-center gap-0.5 rounded-2xl bg-[#E9F7FF] text-[#063A63] active:scale-95"
        >
          <Phone className="size-5" />
          <span className="text-[13px] font-bold leading-none">{L("कॉल", "Call", "कॉल")}</span>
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
          className="flex h-12 !min-h-0 w-16 flex-col items-center justify-center gap-0.5 rounded-2xl bg-[#E9F7FF] text-[#063A63] active:scale-95"
        >
          <Store className="size-5" />
          <span className="text-[13px] font-bold leading-none">{L("दालने", "Stores", "शाखाएं")}</span>
        </Link>
      </div>
    </nav>

    {nearestSheet}

    {/* ===== Tablet / desktop: floating Call button (visit-or-call; no WhatsApp ordering) ===== */}
    <div
      aria-label="Quick Actions Floating Hub"
      className={`fixed bottom-5 right-4 z-40 hidden flex-col items-end gap-3 transition-all duration-300 sm:bottom-7 sm:right-6 sm:flex ${
        hide ? "opacity-0 pointer-events-none translate-y-6" : "opacity-100 translate-y-0"
      }`}
    >
      {/* Round call button; the number slides out on hover / keyboard focus, so it never covers content */}
      <a
        href={`tel:${phoneTel}`}
        aria-label={`${L("कॉल करा", "Call", "कॉल करें")} ${PLACEHOLDERS.CONTACT_PHONE}`}
        className="group relative flex h-14 items-center rounded-full bg-[#0A9AD9] p-1.5 text-white shadow-[0_16px_32px_-12px_rgba(10,154,217,0.75)] ring-1 ring-white/25 active:scale-95"
      >
        <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white text-[#0A9AD9]">
          <Phone className="size-5 fill-[#0A9AD9]" />
        </span>
        <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr] motion-reduce:transition-none">
          <span className="overflow-hidden whitespace-nowrap">
            <span className="block pl-3 pr-4 text-base font-bold tabular-nums">{PLACEHOLDERS.CONTACT_PHONE}</span>
          </span>
        </span>
      </a>
    </div>
    </>
  );
}
