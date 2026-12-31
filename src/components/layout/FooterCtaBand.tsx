"use client";

import React from "react";
import { useLocale } from "next-intl";
import { Phone, Waves, MapPin } from "lucide-react";
import { PLACEHOLDERS } from "@/data/placeholders";
import { useNearestStore } from "./NearestStore";

export function FooterCtaBand() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const deva = isMarathi || isHindi;
  const L = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);
  const phoneTel = PLACEHOLDERS.CONTACT_PHONE.replace(/[^0-9+]/g, "");
  const { findNearest, sheet } = useNearestStore();

  return (
    <aside
      aria-label={L("दालनात या किंवा कॉल करा", "Visit or call", "शाखा पर आएं या कॉल करें")}
      className="relative w-full bg-[#071C2C] text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-12 overflow-hidden border-t border-white/10 z-10"
    >
      {/* 1. Slow Blue Water-Caustics Loop in CSS/SVG */}
      <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden" aria-hidden="true">
        <div className="caustics-ambient absolute -inset-[50%] w-[200%] h-[200%]" />
      </div>

      {/* SVG Turbulence Filter for Caustics Distortion */}
      <svg className="sr-only" aria-hidden="true">
        <filter id="caustics-filter">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.015 0.03"
            numOctaves="3"
            result="noise"
          >
            <animate
              attributeName="baseFrequency"
              dur="24s"
              values="0.015 0.03; 0.025 0.045; 0.015 0.03"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="25" />
        </filter>
      </svg>

      <div className="relative max-w-5xl mx-auto text-center space-y-5 sm:space-y-6 z-10">
        {/* Eyebrow Pill */}
        <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[13px] text-[#6EC6F0] font-bold ${deva ? "font-marathi-display" : "font-mono-accent uppercase tracking-wider"}`}>
          <Waves className="w-3.5 h-3.5 text-[#0A9AD9]" />
          <span>{L("कराड • थेट बंदर लिलाव", "KARAD • DAWN HARBOUR SOURCING", "कराड • सीधे बंदरगाह नीलामी")}</span>
        </div>

        {/* H2 Title [C] */}
        <h2
          className={`text-[1.75rem] sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.2] ${
            deva ? "font-marathi-display" : "font-latin-display"
          }`}
        >
          {L("ताजे मासे, घरच्या जेवणासाठी", "Turn Fresh Catch Into Family Dinners", "ताज़ा मछली, घर के खाने के लिए")}
        </h2>

        {/* Subhead [C] — visit-or-call only */}
        <p
          className={`text-base sm:text-lg text-white/75 max-w-2xl mx-auto leading-relaxed ${
            deva ? "font-marathi-body" : "font-sans"
          }`}
        >
          {L(
            "विश्वासार्ह ताजी मासोळी. दालनात या किंवा कॉल करा — आजची आवक काय आहे ते आम्ही सांगू.",
            "Fresh fish you can trust. Visit a store or give us a call — we'll tell you what came in today.",
            "भरोसेमंद ताज़ा मछली। शाखा पर आएं या कॉल करें — आज की आवक हम बताएंगे।"
          )}
        </p>

        {/* CTAs: nearest store + call */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            id="footer-band-nearest-cta"
            type="button"
            onClick={findNearest}
            aria-haspopup="dialog"
            className={`w-full sm:w-auto min-h-12 px-9 py-4 rounded-full bg-[#0A9AD9] hover:bg-[#6EC6F0] text-white hover:text-[#02111F] font-bold shadow-lg hover:shadow-[0_4px_24px_rgba(10,154,217,0.5)] transition-all duration-200 flex items-center justify-center gap-2.5 active:scale-95 cursor-pointer ${
              deva ? "font-marathi-display text-[1.02rem]" : "font-mono-accent text-[13px] uppercase tracking-wider"
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>{L("जवळचे दालन शोधा", "Find Nearest Store", "नज़दीकी शाखा खोजें")}</span>
          </button>

          <a
            href={`tel:${phoneTel}`}
            className={`w-full sm:w-auto min-h-12 px-8 py-4 rounded-full bg-white/10 hover:bg-white text-white hover:text-[#02111F] border border-white/15 font-bold transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
              deva ? "font-marathi-display text-[1.02rem]" : "font-mono-accent text-[13px] uppercase tracking-wider"
            }`}
          >
            <Phone className="w-4 h-4 text-[#0A9AD9]" />
            <span>
              {L("कॉल करा", "Call", "कॉल करें")} <span className="tabular-nums">{PLACEHOLDERS.CONTACT_PHONE}</span>
            </span>
          </a>
        </div>
      </div>

      {sheet}

      <style jsx>{`
        .caustics-ambient {
          background: radial-gradient(
              circle at 30% 40%,
              rgba(10, 154, 217, 0.45) 0%,
              transparent 60%
            ),
            radial-gradient(
              circle at 70% 60%,
              rgba(110, 198, 240, 0.35) 0%,
              transparent 55%
            );
          filter: url(#caustics-filter);
          animation: causticsDrift 18s ease-in-out infinite alternate;
        }

        @keyframes causticsDrift {
          0% {
            transform: translate(0, 0) scale(1);
          }
          50% {
            transform: translate(-3%, 2%) scale(1.05);
          }
          100% {
            transform: translate(2%, -3%) scale(0.98);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .caustics-ambient {
            animation: none !important;
            filter: none !important;
          }
        }
      `}</style>
    </aside>
  );
}
