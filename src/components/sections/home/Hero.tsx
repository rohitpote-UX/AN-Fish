"use client";

import { DateFruitIcon } from "@/components/ui/DateFruitIcon";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowRight, MapPin, Scissors, ShieldCheck, ChevronDown, Snowflake, Heart } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useNearestStore } from "@/components/layout/NearestStore";
import { availabilityText, priceText, type SitePricing } from "@/lib/sitePricingShared";

type L = { mr: string; en: string; hi: string };

/** Rotating showcase: real photos; prices come live from today's admin stock sheet (by species slug). */
const SHOWCASE: { id: string; slug: string; img: string; name: L; alt: L }[] = [
  {
    id: "pomfret",
    slug: "silver-pomfret",
    img: "/media/hero/pomfret-large.webp",
    name: { mr: "सिल्व्हर पापलेट", hi: "सिल्वर पापलेट", en: "Silver Pomfret" },
    alt: { mr: "ताजा सिल्व्हर पापलेट", hi: "ताजा सिल्वर पापलेट", en: "Fresh Silver Pomfret on ice" },
  },
  {
    id: "surmai",
    slug: "king-seer-surmai",
    img: "/media/hero/surmai-large.webp",
    name: { mr: "किंग सुरमई", hi: "किंग सुरमई", en: "King Surmai" },
    alt: { mr: "ताजे किंग सुरमई स्टेक्स", hi: "ताजे किंग सुरमई स्टेक्स", en: "Fresh King Surmai steaks on ice" },
  },
  {
    id: "prawns",
    slug: "royal-tiger-prawns",
    img: "/media/hero/prawns-large.webp",
    name: { mr: "रॉयल टायगर कोळंबी", hi: "रॉयल टाइगर प्रॉन्स", en: "Royal Tiger Prawns" },
    alt: { mr: "ताजी टायगर कोळंबी", hi: "ताजे टाइगर प्रॉन्स", en: "Fresh Royal Tiger Prawns on ice" },
  },
  {
    id: "rawas",
    slug: "indian-salmon-rawas",
    img: "/media/hero/rawas-large.webp",
    name: { mr: "इंडियन सामन (रावस)", hi: "इंडियन सैल्मन (रावस)", en: "Indian Salmon (Rawas)" },
    alt: { mr: "ताजे रावस स्टेक्स", hi: "ताजे रावस स्टेक्स", en: "Fresh Rawas (Indian Salmon) steaks on ice" },
  },
];

const ROTATE_MS = 4500;

const HEADLINE_MS = 3200;

/**
 * Big gold headline that alternates between phrases: "कराडची लाडकी मासोळी" ⇄ "खुश राहा आणि मासे खावा!".
 * An invisible stack of all phrases reserves the tallest height so nothing below jumps.
 * Static (first phrase only) for reduced-motion users.
 */
function RotatingHeadline({ phrases, reduce }: { phrases: string[]; reduce: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setI((n) => (n + 1) % phrases.length), HEADLINE_MS);
    return () => clearInterval(id);
  }, [reduce, phrases.length]);

  const gold =
    "bg-gradient-to-r from-[#FBBF24] via-[#FCD34D] to-[#FBBF24] bg-clip-text text-[clamp(2.2rem,4.8vw,3.9rem)] font-black leading-[1.2] tracking-tight text-transparent";
  const idx = i % phrases.length;
  return (
    <span className="grid [&>*]:col-start-1 [&>*]:row-start-1">
      {phrases.map((p) => (
        <span key={p} aria-hidden="true" className={`invisible ${gold}`}>
          {p}
        </span>
      ))}
      <AnimatePresence initial={false} mode="wait">
        <motion.span
          key={phrases[idx]}
          className={gold}
          initial={reduce ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -16 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          {phrases[idx]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function HeroShowcase({ t, reduce, pricing, locale }: { t: (v: L) => string; reduce: boolean; pricing: SitePricing | null; locale: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const item = SHOWCASE[index];
  const price = priceText(pricing, item.slug, locale);
  const avail = availabilityText(pricing, item.slug, locale);

  // Auto-rotate (off for reduced-motion users, paused on hover/focus)
  useEffect(() => {
    if (reduce || paused) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % SHOWCASE.length), ROTATE_MS);
    return () => clearTimeout(id);
  }, [index, paused, reduce]);

  // Subtle 3D tilt that follows the pointer (fine pointers only)
  const rx = useSpring(useMotionValue(0), { stiffness: 140, damping: 16 });
  const ry = useSpring(useMotionValue(0), { stiffness: 140, damping: 16 });
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse" || !cardRef.current) return;
    const r = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry.set(px * 8);
    rx.set(-py * 8);
  };
  const resetTilt = () => {
    rx.set(0);
    ry.set(0);
    setPaused(false);
  };

  return (
    <motion.div
      {...(reduce
        ? {}
        : {
            initial: { opacity: 0, scale: 0.94 },
            animate: { opacity: 1, scale: 1 },
            transition: { duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] as const },
          })}
      className="relative mx-auto w-full max-w-md [perspective:1200px] lg:max-w-none"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={resetTilt}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <motion.div
        ref={cardRef}
        onPointerMove={onMove}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className="relative"
      >
        <div className="relative aspect-square overflow-hidden rounded-[2rem] border border-white/30 bg-white shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
          <AnimatePresence initial={false}>
            <motion.div
              key={item.id}
              className="absolute inset-0"
              initial={reduce ? false : { opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              <Image
                src={item.img}
                alt={t(item.alt)}
                fill
                priority={index === 0}
                sizes="(min-width:1024px) 40vw, 90vw"
                className="object-cover"
              />
            </motion.div>
          </AnimatePresence>

          {/* Soft navy fade behind the caption for legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#071A24]/60 to-transparent"
          />

          {/* Caption: name + live price swap with the photo */}
          <div
            className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#071A24]/85 px-4 py-3 backdrop-blur-md"
            style={{ transform: "translateZ(30px)" }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={item.id}
                className="flex min-w-0 flex-1 items-center justify-between gap-3"
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                aria-live="polite"
              >
                <div className="min-w-0">
                  <p className="truncate font-marathi-display text-[15px] font-bold text-white">{t(item.name)}</p>
                  {avail ? (
                    <p className={`text-[13px] font-semibold ${avail.ok ? "text-emerald-300" : "text-rose-300"}`}>{avail.text}</p>
                  ) : (
                    <p className="text-[13px] text-white/65">{t({ mr: "आजचा दर", hi: "आज का भाव", en: "Today's rate" })}</p>
                  )}
                </div>
                <p className={`shrink-0 text-right font-marathi-display font-extrabold text-[#FBBF24] ${price.live ? "text-lg" : "text-[14px] leading-tight"}`}>{price.text}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Floating freshness chip */}
        <motion.div
          animate={reduce ? undefined : { y: [0, -8, 0] }}
          transition={reduce ? undefined : { duration: 6, repeat: Infinity, ease: "easeInOut" }}
          style={{ transform: "translateZ(60px)" }}
          className="absolute -left-3 top-8 flex items-center gap-2.5 rounded-2xl border border-white/20 bg-white px-4 py-2.5 text-[#071A24] shadow-xl sm:-left-6"
        >
          <span className="grid size-8 place-items-center rounded-full bg-[#0A9AD9]/15 text-[#0A9AD9]">
            <Snowflake className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[13px] font-bold leading-tight">
            {t({ mr: "ताजी आवक", hi: "ताजी आवक", en: "Fresh Arrival" })}
            <span className="block font-medium text-[#071A24]/60">
              {t({ mr: "०°C – २°C चिल्ड", hi: "०°C – २°C चिल्ड", en: "Chilled 0°C – 2°C" })}
            </span>
          </span>
        </motion.div>
      </motion.div>

      {/* Pager dots */}
      <div className="mt-2 flex items-center justify-center" role="tablist" aria-label={t({ mr: "निवडक मासे", hi: "चुनी हुई मछलियां", en: "Featured fish" })}>
        {SHOWCASE.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={t(s.name)}
            onClick={() => setIndex(i)}
            className="group grid size-11 place-items-center"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                i === index ? "w-8 bg-[#FBBF24]" : "w-3 bg-white/35 group-hover:bg-white/60"
              }`}
            />
          </button>
        ))}
      </div>
    </motion.div>
  );
}

/** Cheapest dates pack currently on sale (from the admin's khajur products). */
export type KhajurTeaser = { price: number; unit: string; image: string | null };

export function Hero({ khajur, pricing = null }: { khajur?: KhajurTeaser | null; pricing?: SitePricing | null }) {
  const locale = useLocale();
  const reduce = useReducedMotion();
  const t = (v: L) => (locale === "mr" ? v.mr : locale === "hi" ? v.hi : v.en);

  const { findNearest, sheet: nearestSheet } = useNearestStore();

  const scrollToCatch = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const el = document.getElementById("todays-catch");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  // Subtle staggered entrance (disabled for reduced-motion users)
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  const trust = [
    {
      icon: ShieldCheck,
      text: t({ mr: "१००% फॉर्मेलिन व केमिकलमुक्त", hi: "१००% फॉर्मेलिन व केमिकल मुक्त", en: "100% Formalin & Chemical Free" }),
    },
    {
      icon: Scissors,
      text: t({ mr: "मोफत स्वच्छता व कटिंग", hi: "मुफ्त सफाई व कटिंग", en: "Free cleaning & cutting" }),
    },
    {
      icon: MapPin,
      text: t({ mr: "कराड · जि. सातारा", hi: "कराड · जि. सातारा", en: "Karad · Satara Dist." }),
    },
  ];

  const ribbon = [
    t({ mr: "सिल्व्हर पापलेट", hi: "सिल्वर पापलेट", en: "Silver Pomfret" }),
    t({ mr: "किंग सुरमई", hi: "किंग सुरमई", en: "King Surmai" }),
    t({ mr: "रॉयल टायगर कोळंबी", hi: "रॉयल टाइगर प्रॉन्स", en: "Royal Tiger Prawns" }),
    t({ mr: "इंडियन सामन (रावस)", hi: "इंडियन सैल्मन (रावस)", en: "Indian Salmon (Rawas)" }),
    t({ mr: "चंदेरी बांगडा", hi: "बांगड़ा", en: "Fresh Mackerel (Bangda)" }),
    t({ mr: "जिवंत चिंबोरी", hi: "जीवित केकड़ा", en: "Live Mud Crabs" }),
    t({ mr: "कृष्णा-कोयना रोहू", hi: "कृष्णा-कोयना रोहू", en: "Freshwater Rohu" }),
    t({ mr: "कोयना कटला", hi: "कोयना कतला", en: "Freshwater Catla" }),
    t({ mr: "जिताडा / सीबास", hi: "जिताड़ा / सीबास", en: "Asian Seabass" }),
  ];

  return (
    <section
      id="home"
      aria-label={t({ mr: "ए एन फिश वर्ल्ड", hi: "ए एन फिश वर्ल्ड", en: "AN Fish World" })}
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#071A24] text-white"
    >
      {/* Background: single optimised photo + layered navy gradients (no cycling, lighter on mobile) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 select-none">
        <Image
          src="/media/counter-landscape.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(7,26,36,0.97)_0%,rgba(7,26,36,0.88)_42%,rgba(7,26,36,0.55)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_70%_at_82%_45%,rgba(10,154,217,0.28)_0%,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-[#071A24] to-transparent"
      />

      {/* Main content
          Phones: headline → 2 main buttons → fish photo, then khajur card + trust row.
          Desktop: message (left, 2 rows) + photo (right). */}
      <div className="relative mx-auto flex w-full max-w-7xl flex-1 items-center px-5 pb-12 pt-28 sm:px-8 sm:pt-36 lg:px-12 lg:pb-16 lg:pt-40">
        <div className="grid w-full items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-x-8 lg:gap-y-0">
          {/* LEFT (top): message + main actions */}
          <div className="max-w-2xl lg:col-start-1 lg:row-start-1 lg:self-end">
            <motion.div
              {...rise(0.05)}
              className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 py-1.5 pl-1.5 pr-4 backdrop-blur-md"
            >
              <span className="grid size-8 place-items-center overflow-hidden rounded-full bg-white p-0.5">
                <Image
                  src="/brand/an-fish-logo-badge.webp"
                  alt="AN Fish World"
                  width={32}
                  height={32}
                  priority
                  className="size-full object-contain"
                />
              </span>
              <span className="font-marathi-display text-[13px] font-bold tracking-wide text-[#6EC6F0] sm:text-[0.85rem]">
                {t({
                  mr: "ए एन फिश वर्ल्ड · कराड",
                  hi: "ए एन फिश वर्ल्ड · कराड",
                  en: "AN Fish World · Karad",
                })}
              </span>
            </motion.div>

            <motion.h1 {...rise(0.15)} className="mt-5 font-marathi-display sm:mt-6">
              <RotatingHeadline
                reduce={!!reduce}
                phrases={[
                  t({ mr: "कराडची लाडकी मासोळी", hi: "कराड की चहेती मछली", en: "Karad's Beloved Seafood" }),
                  t({ mr: "खुश राहा आणि मासे खावा!", hi: "मछली खाएं, खुश रहें!", en: "Eat Fresh Fish, Stay Happy!" }),
                ]}
              />
            </motion.h1>

            <motion.p
              {...rise(0.28)}
              className="mt-3 max-w-xl font-marathi-body text-[15px] leading-relaxed text-white/80 sm:mt-5 sm:text-lg"
            >
              {t({
                mr: "समुद्राची खरी चव, थेट रत्नागिरी व मालवणच्या बंदरातून तुमच्या ताटापर्यंत.",
                hi: "समुद्र का असली स्वाद, सीधे रत्नागिरी और मालवण बंदरगाह से आपकी थाली तक।",
                en: "The true taste of the sea, from the Ratnagiri & Malvan harbours straight to your plate.",
              })}
            </motion.p>

            <motion.div {...rise(0.4)} className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-3.5">
              <button
                type="button"
                onClick={findNearest}
                className="group inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-[#0A9AD9] px-7 py-3.5 font-marathi-display text-base font-bold text-white shadow-[0_18px_40px_-14px_rgba(10,154,217,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0B9DD8] hover:shadow-[0_22px_46px_-12px_rgba(10,154,217,0.95)] active:scale-95"
              >
                <MapPin className="size-5 shrink-0" />
                {t({ mr: "आपल्या जवळचे दालन पहा", hi: "अपने पास की शाखा देखें", en: "Find your nearest store" })}
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
              {nearestSheet}
              <a
                href="#todays-catch"
                onClick={scrollToCatch}
                className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-white/35 bg-white/5 px-7 py-3.5 font-marathi-display text-base font-bold text-white backdrop-blur-sm transition-all duration-300 hover:border-white/70 hover:bg-white/15 active:scale-95"
              >
                {t({ mr: "आजची ताजी आवक पहा", hi: "आज की ताजी आवक देखें", en: "View Today's Catch" })}
              </a>
            </motion.div>
          </div>

          {/* RIGHT: rotating product showcase (on phones: right after the buttons) */}
          <div className="mx-auto w-full max-w-[22rem] sm:max-w-md lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-none">
            <HeroShowcase t={t} reduce={!!reduce} pricing={pricing} locale={locale} />
          </div>

          {/* LEFT (bottom): khajur card + trust row */}
          <div className="max-w-2xl lg:col-start-1 lg:row-start-2 lg:self-start lg:pt-5">
            {khajur && (
              <motion.div {...rise(0.46)}>
                <Link
                  href="/khajur"
                  className="group flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-[#E0A93B]/45 bg-[#3B2414]/75 p-2 pr-4 backdrop-blur-sm transition-colors hover:border-[#E0A93B] sm:inline-flex sm:w-auto"
                >
                  <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#E0A93B]/20 text-xl" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin uploads are served by our API */}
                    {khajur.image ? <img src={khajur.image} alt="" className="size-full object-cover" /> : <DateFruitIcon className="size-3/4" />}
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block font-marathi-display text-[15px] font-bold text-white">
                      {t({ mr: "खजूर घरपोच मागवा", hi: "खजूर घर पर मंगाएं", en: "Order dates (khajur) home" })}
                    </span>
                    <span className="mt-0.5 block text-[13px] font-semibold text-[#F4C768]">
                      ₹{khajur.price.toLocaleString("en-IN")} / {khajur.unit} {t({ mr: "पासून", hi: "से", en: "onwards" })}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-[#F4C768] transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </motion.div>
            )}

            <motion.ul
              {...rise(0.52)}
              className="mt-6 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-3 sm:gap-4"
            >
              {trust.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm font-semibold text-white/85">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#0A9AD9]/20 text-[#6EC6F0] ring-1 ring-[#0A9AD9]/30">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="leading-snug">{text}</span>
                </li>
              ))}
            </motion.ul>

            <p className="mt-4 inline-flex items-center gap-2 font-marathi-display text-[13px] font-semibold text-white/70 sm:text-sm">
              <Heart className="size-3.5 shrink-0 fill-[#FB7185] text-[#FB7185]" aria-hidden="true" />
              {t({
                mr: "आमच्या लाडक्या ग्राहकांची लाडकी फिश कंपनी",
                hi: "हमारे चहेते ग्राहकों की चहेती फिश कंपनी",
                en: "The most loved seafood store for our beloved patrons",
              })}
            </p>
          </div>
        </div>

        {/* Scroll indicator */}
        <a
          href="#todays-catch"
          onClick={scrollToCatch}
          aria-label={t({ mr: "आजच्या आवकेकडे जा", hi: "आज की आवक पर जाएं", en: "Scroll to today's catch" })}
          className="absolute bottom-4 left-1/2 hidden -translate-x-1/2 rounded-full p-2 text-white/60 transition-colors hover:text-[#FBBF24] lg:block"
        >
          <ChevronDown className={`size-7 ${reduce ? "" : "animate-bounce"}`} />
        </a>
      </div>

      {/* Catch ribbon */}
      <div className="relative z-10 overflow-hidden border-t border-white/10 bg-[#0A9AD9] py-3 text-white">
        <div className={reduce ? "flex flex-wrap justify-center" : "marquee-track"}>
          {(reduce ? [0] : [0, 1]).map((dup) => (
            <ul
              key={dup}
              className="flex shrink-0 items-center"
              aria-hidden={dup === 1 || reduce ? true : undefined}
            >
              {ribbon.map((item) => (
                <li
                  key={`${dup}-${item}`}
                  className="flex items-center font-marathi-display text-sm font-bold tracking-wide sm:text-base"
                >
                  <span>{item}</span>
                  <span className="mx-4 text-[0.65em] text-[#FBBF24] sm:mx-6">◆</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
