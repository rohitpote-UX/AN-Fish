"use client";

import React from "react";
import { useLocale } from "next-intl";
import { MapPin, Phone } from "lucide-react";
import { useNearestStore } from "@/components/layout/NearestStore";
import { PLACEHOLDERS } from "@/data/placeholders";

const PHONE = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;

export function FinalCta() {
  const locale = useLocale();
  const { findNearest, sheet } = useNearestStore();
  const t = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);

  return (
    <section
      id="final-cta"
      data-section="final-cta"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto z-10 text-center"
    >
      <div className="rounded-3xl bg-gradient-to-b from-[#063A63]/50 via-[#02111F]/80 to-[#05080C] border border-[#6EC6F0]/30 p-8 sm:p-16 backdrop-blur-xl shadow-2xl">
        <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4 font-marathi-display">
          {t("आजची ताजी मासोळी दालनात", "Today's Fresh Catch Is in Store", "आज की ताज़ी मछली दुकान में")}
        </h2>
        <p className="text-base sm:text-lg text-white/80 max-w-xl mx-auto mb-10 leading-relaxed font-marathi-body">
          {t(
            "जवळच्या दालनात या किंवा आजच्या भावासाठी कॉल करा.",
            "Visit your nearest store, or call us for today's price.",
            "नज़दीकी दुकान पर आइए या आज के भाव के लिए कॉल कीजिए।",
          )}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={findNearest}
            className="min-h-[52px] px-8 py-4 rounded-xl bg-[#0A9AD9] hover:bg-[#6EC6F0] hover:text-[#05080C] text-white font-bold text-base transition-colors duration-200 shadow-[0_0_25px_rgba(10,154,217,0.5)] flex items-center gap-2.5 cursor-pointer"
          >
            <MapPin className="w-5 h-5" />
            <span>{t("जवळचे दालन पहा", "Find Nearest Store", "नज़दीकी दुकान देखें")}</span>
          </button>
          <a
            href={`tel:${PHONE.replace(/[^\d+]/g, "")}`}
            className="min-h-[52px] px-7 py-4 rounded-xl bg-[#02111F] border border-white/25 hover:border-white text-white font-bold text-base transition-colors duration-200 flex items-center gap-2.5"
          >
            <Phone className="w-5 h-5 text-[#6EC6F0]" />
            <span>{t("कॉल करा", "Call Us", "कॉल करें")}</span>
          </a>
        </div>
      </div>
      {sheet}
    </section>
  );
}
