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
    <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-3xl border border-[#6EC6F0]/20 bg-[#02111F]/60 p-6 sm:p-8 md:flex-row">
      <div className="flex items-center gap-4">
        <div className="rounded-2xl border border-[#0A9AD9]/40 bg-[#0A9AD9]/20 p-3.5 text-[#6EC6F0]">
          <MapPin className="size-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">
            {L("आपल्या जवळचे दालन शोधा", "Find the store nearest to you", "अपने नज़दीकी दुकान खोजें")}
          </h3>
          <p className="text-sm text-[#E9F7FF]/75">
            {L("दालनात या, ताजी मासोळी स्वतः निवडा — किंवा आधी कॉल करून विचारा.", "Visit, pick your fish yourself — or call ahead to ask.", "दुकान पर आएं, ताज़ी मछली खुद चुनें — या पहले कॉल करके पूछें।")}
          </p>
        </div>
      </div>
      <div className="flex w-full flex-wrap gap-3 md:w-auto">
        <button
          type="button"
          onClick={findNearest}
          className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0A9AD9] px-6 text-sm font-bold text-white transition-colors hover:bg-[#6EC6F0] hover:text-[#05080C] md:flex-none"
        >
          <MapPin className="size-4" />
          {L("जवळचे दालन पहा", "Find nearest store", "नज़दीकी दुकान देखें")}
        </button>
        <a
          href={`tel:${PHONE.replace(/[^0-9+]/g, "")}`}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 text-sm font-bold text-white transition-colors hover:bg-white/10 md:flex-none"
        >
          <Phone className="size-4 text-[#6EC6F0]" />
          {L("कॉल करा", "Call", "कॉल करें")}
        </a>
      </div>
      {sheet}
    </div>
  );
}
