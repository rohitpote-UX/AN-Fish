"use client";

import React from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { motion, useReducedMotion } from "framer-motion";
import { Anchor, ShieldCheck, Scissors, Scale, Leaf, ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { PLACEHOLDERS } from "@/data/placeholders";

/**
 * «आम्हाला का निवडाल?» — ONE compact set of value pillars for the home page.
 * Merges what used to be repeated in the brand-story timeline, the About block and this section.
 */
export function ServicesSection() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const t = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);
  const reduce = useReducedMotion();
  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: "-60px" },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  const pillars = [
    {
      icon: Anchor,
      title: t("थेट बंदरावरून रोजची आवक", "Straight from the harbour, daily", "सीधे बंदरगाह से रोज़ की आवक"),
      desc: t(
        "रत्नागिरी व मालवणच्या पहाटेच्या लिलावातून निवडलेली मासोळी.",
        "Picked at the dawn auctions of Ratnagiri & Malvan.",
        "रत्नागिरी व मालवण की सुबह की नीलामी से चुनी मछली।"
      ),
    },
    {
      icon: ShieldCheck,
      title: t("०°C बर्फात, केमिकलशिवाय", "On 0°C ice, no chemicals", "०°C बर्फ में, बिना केमिकल"),
      desc: t(
        "फॉर्मेलिन किंवा अमोनिया नाही — फक्त नैसर्गिक बर्फाचा गारवा.",
        "No formalin or ammonia — kept fresh on natural ice only.",
        "फॉर्मेलिन या अमोनिया नहीं — सिर्फ प्राकृतिक बर्फ की ठंडक।"
      ),
    },
    {
      icon: Scissors,
      title: t("मोफत स्वच्छता व कटिंग", "Free cleaning & cutting", "मुफ्त सफाई व कटिंग"),
      desc: t(
        "आरओ पाण्याने धुऊन — फ्राय, कालवण किंवा बोनलेस, हवे तसे.",
        "Washed in RO water and cut for fry, curry or boneless — as you like.",
        "आरओ पानी से धोकर — फ्राई, करी या बोनलेस, जैसा चाहें।"
      ),
    },
    {
      icon: Scale,
      title: t("अचूक डिजिटल वजन", "Honest digital weighing", "सटीक डिजिटल वज़न"),
      desc: t(
        "डिजिटल काट्यावर, तुमच्या डोळ्यांसमोर वजन.",
        "Weighed on a digital scale, right in front of you.",
        "डिजिटल तराज़ू पर, आपकी आंखों के सामने वज़न।"
      ),
    },
  ];

  return (
    <section
      id="services"
      className="relative scroll-mt-20 bg-[#F3F9FD] py-10 text-[#071A24] sm:py-14 lg:py-16"
      aria-labelledby="why-us-title"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <div className="mb-6 max-w-2xl sm:mb-8">
          <p className="font-marathi-display text-sm font-bold text-[#0A9AD9]">
            {t("कराडकरांचा विश्वास", "Why Karad trusts us", "कराड का भरोसा")}
          </p>
          <h2 id="why-us-title" className="mt-1 font-marathi-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
            {t("आम्हाला का निवडाल?", "Why choose AN Fish World?", "हमें क्यों चुनें?")}
          </h2>
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {pillars.map(({ icon: Icon, title, desc }, i) => (
            <motion.li
              key={title}
              {...reveal(i * 0.06)}
              className="flex items-start gap-3.5 rounded-2xl border border-[#071A24]/8 bg-white p-4 sm:flex-col sm:p-5"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#0A9AD9]/10 text-[#0A9AD9]">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-marathi-display text-base font-bold leading-snug">{title}</h3>
                <p className="mt-1 font-marathi-body text-[14px] leading-relaxed text-[#071A24]/70">{desc}</p>
              </div>
            </motion.li>
          ))}
        </ul>

        <div className="mt-4 grid gap-3 sm:mt-5 sm:gap-4 lg:grid-cols-[1fr_1.4fr]">
          {/* Soft, non-medical food line */}
          <p className="flex items-center gap-3 rounded-2xl bg-[#E9F7FF] p-4 font-marathi-body text-[15px] font-semibold leading-snug text-[#063A63]">
            <Leaf className="size-5 shrink-0 text-emerald-600" aria-hidden="true" />
            {t("मासे — प्रथिनांनी भरपूर, हलके व पौष्टिक अन्न.", "Fish — high in protein, light and wholesome.", "मछली — प्रोटीन से भरपूर, हल्का व पौष्टिक भोजन।")}
          </p>

          {/* Compact founder card */}
          <div className="flex items-center gap-4 rounded-2xl border border-[#071A24]/8 bg-white p-4">
            <Image
              src="/media/founder-owner-square.webp"
              alt={t(`${PLACEHOLDERS.FOUNDER_NAME} — संस्थापक`, `${PLACEHOLDERS.FOUNDER_NAME} — Founder`, `${PLACEHOLDERS.FOUNDER_NAME} — संस्थापक`)}
              width={64}
              height={64}
              className="size-14 shrink-0 rounded-full object-cover object-top ring-2 ring-[#0A9AD9]/30 sm:size-16"
            />
            <div className="min-w-0 flex-1">
              <p className="font-marathi-display text-base font-bold leading-tight">
                {isMarathi || isHindi ? "अमीर नदाफ" : PLACEHOLDERS.FOUNDER_NAME}
              </p>
              <p className="text-[13px] font-medium text-[#0A9AD9]">
                {isMarathi ? PLACEHOLDERS.FOUNDER_ROLE_MR : isHindi ? "संस्थापक एवं संचालक" : PLACEHOLDERS.FOUNDER_ROLE_EN}
              </p>
              <p className="mt-1 font-marathi-body text-[14px] italic leading-snug text-[#071A24]/75">
                {t(
                  "“कराडकरांना समुद्रासारखाच ताजा मासा मिळावा, हाच आमचा संकल्प.”",
                  "“Karad deserves fish as fresh as at the seashore — that is our promise.”",
                  "“कराड को समुद्र किनारे जैसी ताजी मछली मिले, यही हमारा संकल्प है।”"
                )}
              </p>
            </div>
            <Link
              href="/our-story"
              aria-label={t("आमची कथा वाचा", "Read our story", "हमारी कहानी पढ़ें")}
              className="hidden min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[14px] font-bold text-[#063A63] hover:text-[#0A9AD9] sm:inline-flex"
            >
              {t("आमची कथा", "Our story", "हमारी कहानी")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
