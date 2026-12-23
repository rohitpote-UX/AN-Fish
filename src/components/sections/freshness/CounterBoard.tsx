"use client";

import React from "react";
import { useLocale } from "next-intl";
import { ArrowRight, MapPin, Phone, Radio } from "lucide-react";
import { Link } from "@/i18n/routing";
import { PLACEHOLDERS } from "@/data/placeholders";
import { useNearestStore } from "@/components/layout/NearestStore";

const PHONE = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;

/**
 * Points people to today's live prices (the /catch page reads them from the stores' daily stock sheet)
 * and to the nearest store / a phone call. No static prices, no online ordering.
 */
export function CounterBoard() {
  const locale = useLocale();
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const { findNearest, sheet } = useNearestStore();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 rounded-3xl border border-[#0A9AD9]/20 bg-[#E9F7FF] p-6 text-[#02111F] sm:p-10">
      <div className="flex items-center gap-2">
        <Radio className="size-4 text-[#0A9AD9]" />
        <span className="text-[0.8125rem] font-bold text-[#063A63]">
          {L("आजचा भाव व साठा", "Today's prices & stock", "आज का भाव व स्टॉक")}
        </span>
      </div>
      <h3 className="text-2xl font-bold leading-snug sm:text-3xl">
        {L("आज दालनात काय आहे, ते रोज सकाळी इथे दिसते", "See what's in the stores today, updated every morning", "आज दुकान में क्या है, हर सुबह यहाँ दिखता है")}
      </h3>
      <p className="max-w-2xl text-base leading-relaxed text-[#02111F]/75">
        {L(
          "आमच्या दालनांत रोज सकाळी नोंदवलेला साठा आणि भाव थेट वेबसाइटवर येतो. मासा पाहून निवडायला दालनात या किंवा आधी कॉल करून विचारा.",
          "The stock and prices our stores enter each morning show up on the website directly. Visit to pick your fish, or call ahead to ask.",
          "हमारी दुकानों में हर सुबह दर्ज स्टॉक और भाव सीधे वेबसाइट पर आते हैं। मछली देखकर चुनने के लिए दुकान पर आएं या पहले कॉल करके पूछें।"
        )}
      </p>
      <div className="flex flex-wrap gap-3 border-t border-[#063A63]/10 pt-6">
        <Link
          href="/catch"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0A9AD9] px-6 text-sm font-bold text-white transition-colors hover:bg-[#063A63]"
        >
          {L("आजची आवक व भाव पहा", "See today's catch & prices", "आज की आवक व भाव देखें")}
          <ArrowRight className="size-4" />
        </Link>
        <button
          type="button"
          onClick={findNearest}
          className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-[#063A63]/20 bg-white px-6 text-sm font-bold text-[#063A63] transition-colors hover:border-[#0A9AD9]"
        >
          <MapPin className="size-4 text-[#0A9AD9]" />
          {L("जवळचे दालन पहा", "Find nearest store", "नज़दीकी दुकान देखें")}
        </button>
        <a
          href={`tel:${PHONE.replace(/[^0-9+]/g, "")}`}
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#063A63]/20 bg-white px-6 text-sm font-bold text-[#063A63] transition-colors hover:border-[#0A9AD9]"
        >
          <Phone className="size-4 text-[#0A9AD9]" />
          {L("कॉल करा", "Call", "कॉल करें")}
        </a>
      </div>
      {sheet}
    </div>
  );
}
