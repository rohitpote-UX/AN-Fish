"use client";

import React from "react";
import { useLocale } from "next-intl";
import { useScrollStore } from "@/store/scroll";
import { PLACEHOLDERS } from "@/data/placeholders";
import { MapPin, MessageCircle, Phone, Store } from "lucide-react";
import { usePathname } from "next/navigation";
import { Link } from "@/i18n/routing";
import { useNearestStore } from "./NearestStore";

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

    {nearestSheet}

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
