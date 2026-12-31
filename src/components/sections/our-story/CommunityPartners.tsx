"use client";

import React from "react";
import { useLocale } from "next-intl";
import { InstagramIcon, YoutubeIcon } from "@/components/ui/SocialIcons";
import { MapPin, Users } from "lucide-react";
import { Link } from "@/i18n/routing";
import { PLACEHOLDERS } from "@/data/placeholders";
import { BRANCHES_LIST } from "@/data/branches";

/** Retail stores (port intake centres are not shops). */
const STORE_COUNT = BRANCHES_LIST.filter((b) => b.type !== "port").length;

export function CommunityPartners() {
  const locale = useLocale();
  const isEn = locale === "en";
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);

  const card = "relative min-h-[5.5rem] p-4 pl-[4.75rem] sm:min-h-0 sm:p-6 rounded-3xl bg-white border border-[#071A24]/8 shadow-xs hover:shadow-lg transition-all duration-300 text-left group block";

  return (
    <section
      aria-label={L("समुदाय", "Community", "समुदाय")}
      className="py-12 sm:py-20 bg-[#F4FAFD] text-center space-y-8 sm:space-y-12"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-12 space-y-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#071A24]/10 text-[0.8125rem] text-[#0A9AD9] font-bold shadow-xs">
          <Users className="w-3.5 h-3.5" />
          <span>{L("समुदाय व विश्वास", "Community & trust", "समुदाय व भरोसा")}</span>
        </div>

        <blockquote
          className={`text-[1.75rem] sm:text-4xl lg:text-5xl font-bold text-[#071A24] tracking-tight leading-[1.08] ${
            isEn ? "font-latin-display" : "font-marathi-display"
          }`}
        >
          &ldquo;{L(
            "जेव्हा ताजेपणाशी कोणतीही तडजोड चालत नाही, तेव्हा कुटुंबे निवडतात ए एन फिश वर्ल्ड.",
            "When freshness isn't negotiable, families choose AN Fish World.",
            "जब ताज़गी से कोई समझौता नहीं, तब परिवार चुनते हैं ए एन फिश वर्ल्ड।"
          )}&rdquo;
        </blockquote>

        <p className={`text-base sm:text-lg text-[#071A24]/70 max-w-2xl mx-auto ${isEn ? "font-sans" : "font-marathi-body"}`}>
          {L(
            "कराड परिसरातील कुटुंबांचा रोजचा विश्वास — दालनात या, मासा पाहून निवडा.",
            "The everyday trust of families around Karad — visit a store and pick your fish yourself.",
            "कराड क्षेत्र के परिवारों का रोज़ का भरोसा — दुकान पर आएं, मछली देखकर चुनें।"
          )}
        </p>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-12 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6">
        <a href={PLACEHOLDERS.INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={`${card} hover:border-[#E1306C]/40`}>
          <div className="absolute left-4 top-1/2 -translate-y-1/2 sm:static sm:translate-y-0 w-11 h-11 rounded-2xl bg-[#E1306C]/10 text-[#E1306C] flex items-center justify-center sm:mb-4 group-hover:scale-110 transition-transform">
            <InstagramIcon className="w-5 h-5 text-[#E1306C]" />
          </div>
          <span className="text-xl sm:text-2xl font-black !leading-tight text-[#071A24] block">{PLACEHOLDERS.INSTAGRAM_FOLLOWERS}</span>
          <span className="text-sm font-bold text-[#071A24] block mt-1">{L("इन्स्टाग्राम फॉलोअर्स", "Instagram followers", "इंस्टाग्राम फॉलोअर्स")}</span>
          <span className="text-[0.8125rem] text-[#071A24]/55 block mt-0.5">{PLACEHOLDERS.INSTAGRAM_HANDLE}</span>
        </a>

        <a href={PLACEHOLDERS.YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className={`${card} hover:border-[#FF0000]/40`}>
          <div className="absolute left-4 top-1/2 -translate-y-1/2 sm:static sm:translate-y-0 w-11 h-11 rounded-2xl bg-[#FF0000]/10 text-[#FF0000] flex items-center justify-center sm:mb-4 group-hover:scale-110 transition-transform">
            <YoutubeIcon className="w-5 h-5 text-[#FF0000]" />
          </div>
          <span className="text-xl sm:text-2xl font-black !leading-tight text-[#071A24] block">YouTube</span>
          <span className="text-sm font-bold text-[#071A24] block mt-1">{L("आमचे व्हिडिओ पहा", "Watch our videos", "हमारे वीडियो देखें")}</span>
          <span className="text-[0.8125rem] text-[#071A24]/55 block mt-0.5">@anfishworld</span>
        </a>

        <Link href="/branches" className={`${card} hover:border-emerald-500/40`}>
          <div className="absolute left-4 top-1/2 -translate-y-1/2 sm:static sm:translate-y-0 w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center sm:mb-4 group-hover:scale-110 transition-transform">
            <MapPin className="w-5 h-5" />
          </div>
          <span className="text-xl sm:text-2xl font-black !leading-tight text-[#071A24] block tabular-nums">{locale === "en" ? STORE_COUNT : STORE_COUNT.toLocaleString("mr-IN")}</span>
          <span className="text-sm font-bold text-[#071A24] block mt-1">{L("दालने", "Stores", "दुकानें")}</span>
          <span className="text-[0.8125rem] text-[#071A24]/55 block mt-0.5">{L("जवळचे दालन पहा", "Find your nearest", "नज़दीकी दुकान देखें")}</span>
        </Link>
      </div>
    </section>
  );
}
