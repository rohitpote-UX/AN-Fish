"use client";

import React from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { Camera } from "lucide-react";
import { STORE_PHOTOS } from "@/data/realPhotos";

export function PhotoMarqueeStack() {
  const locale = useLocale();
  const isMarathi = locale === "mr" || locale === "hi";
  const L = (t: { mr: string; en: string; hi: string }) => (locale === "en" ? t.en : locale === "hi" ? t.hi : t.mr);

  // Four copies so each half is wider than large screens, for a continuous infinite horizontal scroll
  const items = [...STORE_PHOTOS, ...STORE_PHOTOS, ...STORE_PHOTOS, ...STORE_PHOTOS];

  return (
    <section
      aria-label="Fresh Fish that Families Talk About"
      className="py-12 sm:py-20 bg-[#F4FAFD] overflow-hidden select-none space-y-12"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#071A24]/10 text-[0.8125rem] font-mono-accent text-[#0A9AD9] uppercase tracking-wider font-bold shadow-xs">
          <Camera className="w-3.5 h-3.5" />
          <span>{isMarathi ? "दृश्य प्रवास" : "In pictures"}</span>
        </div>

        <h2
          className={`text-[1.75rem] sm:text-4xl lg:text-5xl font-bold text-[#071A24] tracking-[-0.04em] leading-[1.02] ${
            isMarathi ? "font-marathi-display" : "font-latin-display"
          }`}
        >
          {L({ mr: "कुटुंबे ज्याची आपुलकीने चर्चा करतात ती ताजी मासोळी.", en: "Fresh Fish that Families Talk About.", hi: "ताज़ी मछली, जिसकी चर्चा हर परिवार में है।" })}
        </h2>

        <p
          className={`text-base sm:text-lg text-[#071A24]/70 max-w-2xl mx-auto ${
            isMarathi ? "font-marathi-body" : "font-sans"
          }`}
        >
          {L({ mr: "आमच्या दालनांतले आणि रोजच्या आवकेचे खरे फोटो.", en: "Real photos from our stores and our daily catch.", hi: "हमारी शाखाओं और रोज़ की आवक की असली तस्वीरें।" })}
        </p>
      </div>

      {/* The brand's own photos */}
      <div className="flex w-max shrink-0 items-center gap-6 animate-photo-marquee hover:[animation-play-state:paused] cursor-grab">
        {items.map((photo, idx) => (
          <div
            key={idx}
            className="w-60 sm:w-72 aspect-[4/5] rounded-3xl overflow-hidden bg-[#E9F7FF] relative shadow-[0_24px_48px_-30px_rgba(7,26,36,0.7)] transition-all duration-300 group shrink-0"
          >
            <Image
              src={photo.src}
              alt={idx < STORE_PHOTOS.length ? L(photo.name) : ""}
              style={{ objectPosition: photo.pos }}
              fill
              sizes="(max-width: 640px) 240px, 288px"
              className="object-cover group-hover:scale-108 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

            <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
              <p className="font-marathi-display text-base sm:text-lg font-bold leading-snug">
                {L(photo.name)}
              </p>
            </div>
          </div>
        ))}
      </div>

      <style jsx>{`
        @keyframes photoMarquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .animate-photo-marquee {
          animation: photoMarquee 42s linear infinite;
        }
        @media (max-width: 768px) {
          .animate-photo-marquee {
            animation-duration: 28s;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-photo-marquee {
            animation: none !important;
            transform: none !important;
          }
        }
      `}</style>
    </section>
  );
}
