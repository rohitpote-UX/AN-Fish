"use client";

import React from "react";
import { MapPin, Phone } from "lucide-react";
import { PLACEHOLDERS } from "@/data/placeholders";
import { useNearestStore } from "@/components/layout/NearestStore";

const PHONE = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;

/** "Visit or call" bar for the stores list: nearest store by GPS + head-office call. */
export function BranchesVisitBar({ locale }: { locale: string }) {
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const { findNearest, sheet } = useNearestStore();
  return (
    <div className="mt-6 flex flex-col justify-between gap-4 rounded-3xl border border-[#0A9AD9]/40 bg-gradient-to-r from-[#0A9AD9]/25 to-[#063A63]/40 p-5 sm:p-6 md:flex-row md:items-center">
      <div className="flex items-center gap-4">
        <div className="hidden rounded-2xl bg-[#0A9AD9] p-3.5 text-white sm:block">
          <MapPin className="size-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">
            {L("आपल्या जवळचे दालन शोधा", "Find the store nearest to you", "अपने नज़दीकी दुकान खोजें")}
          </h3>
          <p className="text-[0.9375rem] leading-snug text-[#E9F7FF]/80">
            {L("दालनात या, ताजी मासोळी स्वतः निवडा — किंवा आधी कॉल करून विचारा.", "Visit, pick your fish yourself — or call ahead to ask.", "दुकान पर आएं, ताज़ी मछली खुद चुनें — या पहले कॉल करके पूछें।")}
          </p>
        </div>
      </div>
      <div className="flex w-full gap-2.5 md:w-auto">
        <button
          type="button"
          onClick={findNearest}
          className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0A9AD9] px-5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-[#6EC6F0] hover:text-[#05080C] md:flex-none"
        >
          <MapPin className="size-4" />
          {L("जवळचे दालन पहा", "Find nearest store", "नज़दीकी दुकान देखें")}
        </button>
        <a
          href={`tel:${PHONE.replace(/[^0-9+]/g, "")}`}
          className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-white/10 md:flex-none"
        >
          <Phone className="size-4 text-[#6EC6F0]" />
          {L("कॉल करा", "Call", "कॉल करें")}
        </a>
      </div>
      {sheet}
    </div>
  );
}
