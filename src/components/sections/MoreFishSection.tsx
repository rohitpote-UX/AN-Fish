"use client";

import React from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { MORE_FISH } from "@/data/realPhotos";

/**
 * Real photos of the other fish that reach the stores. No prices or stock here: what is in changes daily.
 * `page` = dark catch page; `home` = light home page with a link to the full list.
 */
export function MoreFishSection({ variant }: { variant: "page" | "home" }) {
  const locale = useLocale();
  const L = (t: { mr: string; en: string; hi: string }) => (locale === "en" ? t.en : locale === "hi" ? t.hi : t.mr);
  const dark = variant === "page";

  return (
    <section aria-labelledby="more-fish-title" className={dark ? "pb-16 text-white" : "bg-[#F3F9FD] py-10 text-[#071A24] sm:py-14 lg:py-16"}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="more-fish-title" className="font-marathi-display text-[1.75rem] font-extrabold !leading-tight sm:text-4xl">
              {L({ mr: "आणखी ताजी मासोळी", en: "More fresh fish", hi: "और भी ताज़ी मछली" })}
            </h2>
            <p className={`mt-2 max-w-xl font-marathi-body text-[15px] leading-relaxed sm:text-base ${dark ? "text-[#E9F7FF]/80" : "text-[#071A24]/70"}`}>
              {L({
                mr: "आमच्याकडे आलेल्या माशांचे खरे फोटो. आवक रोज बदलते, आज काय आहे ते कॉल करून विचारा.",
                en: "Real photos of fish we have received. The catch changes daily, so call to ask what's in today.",
                hi: "हमारे यहाँ आई मछलियों की असली तस्वीरें। आवक रोज़ बदलती है, आज क्या है यह कॉल करके पूछें।",
              })}
            </p>
          </div>
          {!dark && (
            <Link href="/catch" className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start font-bold text-[#0A6E9C] hover:text-[#063A63] sm:self-auto">
              {L({ mr: "सर्व मासे पहा", en: "See all fish", hi: "सभी मछलियां देखें" })} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        {/* phones swipe sideways, larger screens see every photo */}
        <ul className="-mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-7">
          {MORE_FISH.map((f) => (
            <li key={f.id} className="group relative aspect-[3/4] w-[42vw] shrink-0 snap-start overflow-hidden rounded-2xl bg-[#0B2433] sm:w-auto">
              <Image src={f.src} alt={L(f.name)} fill sizes="(max-width: 640px) 42vw, (max-width: 1024px) 25vw, 180px" style={{ objectPosition: f.pos }} className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#02111F]/90 to-transparent" />
              <h3 className="absolute inset-x-3 bottom-3 font-marathi-display text-base font-bold !leading-snug text-white">{L(f.name)}</h3>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
