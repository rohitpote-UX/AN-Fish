"use client";

import React, { useRef } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useGSAP } from "@gsap/react";
import { ArrowRight, MapPin } from "lucide-react";
import { gsap } from "@/lib/gsap";
import { Link } from "@/i18n/routing";
import { PLACEHOLDERS } from "@/data/placeholders";
import { useBranches } from "@/components/providers/BranchesProvider";
import { isShop } from "@/lib/branchList";

export function StoryHero() {
  // Facts strip: everything is counted from the stores data (ports are not shops).
  const stores = useBranches().filter(isShop);
  const districts = new Set(stores.map((b) => b.districtEn).filter(Boolean)).size;
  const locale = useLocale();
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const num = (v: number | string) => (locale === "en" ? String(v) : String(v).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]));
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(".story-line", { yPercent: 110, duration: 0.85, stagger: 0.1, delay: 0.1 })
        .from(".story-fade", { y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.08 }, "-=0.45")
        .from(".story-photo", { scale: 1.08, duration: 1.4, ease: "power2.out" }, 0);
    },
    { scope: ref, dependencies: [locale] }
  );

  const lines =
    locale === "en"
      ? ["Advancing What", "Fresh Fish", "Can Mean to a Family."]
      : locale === "hi"
        ? ["एक परिवार के लिए ताज़ी मछली", "क्या होती है, इसकी नई परिभाषा", "हर रसोई तक पहुँचाना।"]
        : ["एका कुटुंबासाठी ताजी मासोळी", "म्हणजे काय, याची नवी व्याख्या", "प्रत्येक स्वयंपाकघरात पोहोचवणे."];

  const facts = [
    { v: num(PLACEHOLDERS.FOUNDING_YEAR), l: L("पासून तुमच्या सेवेत", "Serving you since", "से आपकी सेवा में") },
    { v: num(stores.length), l: L("दालने", "Stores", "शाखाएं") },
    { v: num(districts), l: L("जिल्ह्यांत विस्तार", "Districts", "ज़िलों में विस्तार") },
    { v: num("0") + "°C", l: L("शीतसाखळी", "Cold chain", "कोल्ड चेन") },
  ];

  return (
    <section ref={ref} id="story-hero" aria-labelledby="story-title">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#02111F] via-[#062B49] to-[#063A63] pb-24 pt-32 text-white sm:pb-32 sm:pt-40">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[36rem] rounded-full bg-[#0A9AD9]/25 blur-[110px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-52 -left-32 size-[30rem] rounded-full bg-[#6EC6F0]/10 blur-[100px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:px-12">
          <div>
            <p className="story-fade flex items-center gap-3 font-marathi-display text-[0.9375rem] font-semibold text-[#F4C768]">
              <span aria-hidden="true" className="h-px w-10 bg-[#F4C768]/70" />
              {L("आमची गोष्ट", "Our story", "हमारी कहानी")}
            </p>

            <h1
              id="story-title"
              className={`mt-5 text-[clamp(1.35rem,6.9vw,1.75rem)] font-extrabold sm:text-[2.75rem] lg:text-[2.1rem] xl:text-[2.7rem] ${locale === "en" ? "font-latin-display !leading-[1.12]" : "font-marathi-display !leading-[1.3] [word-spacing:0.08em]"}`}
            >
              {lines.map((line, i) => (
                <span key={line} className="block overflow-hidden">
                  <span className={`story-line block ${i === 1 ? "text-[#6EC6F0]" : ""}`}>{line}</span>
                </span>
              ))}
            </h1>

            <p className="story-fade mt-5 max-w-xl font-marathi-body text-base leading-relaxed text-white/75 sm:text-lg">
              {L(
                "कोकणच्या किनाऱ्यावर जन्म, कराडमध्ये विस्तार. पहाटेचा लिलाव, ०°C शीतसाखळी आणि शून्य केमिकल्सच्या अखंड विश्वासावर आधारलेला आमचा प्रवास.",
                "Born on the coast, perfected in Karad. A journey built on dawn harbour auctions, a 0°C cold chain and zero chemical preservatives.",
                "कोंकण के किनारे जन्म, कराड में विस्तार। सुबह की नीलामी, ०°C कोल्ड चेन और शून्य केमिकल के अटूट भरोसे पर टिका हमारा सफ़र।"
              )}
            </p>

            <div className="story-fade mt-8 flex flex-wrap gap-3">
              <Link
                href="/branches"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0A9AD9] px-6 font-marathi-display text-base font-bold text-white shadow-[0_16px_34px_-14px_rgba(10,154,217,0.9)] transition-colors hover:bg-[#6EC6F0] hover:text-[#02111F]"
              >
                <MapPin className="size-5" aria-hidden="true" />
                {L("आमची दालने पहा", "See our stores", "हमारी शाखाएं देखें")}
              </Link>
              <a
                href="#trust-need"
                className="group inline-flex min-h-12 items-center gap-2 rounded-full border border-white/25 px-6 font-marathi-display text-base font-bold text-white transition-colors hover:bg-white/10"
              >
                {L("गोष्ट वाचा", "Read the story", "कहानी पढ़ें")}
                <ArrowRight className="size-4 rotate-90 text-[#F4C768] transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            {/* thin gold frame set behind the photo */}
            <div aria-hidden="true" className="absolute -bottom-3 -right-3 left-6 top-6 rounded-[2rem] border border-[#F4C768]/50 sm:-bottom-5 sm:-right-5" />
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-[0_50px_90px_-40px_rgba(0,0,0,0.9)] lg:aspect-[1/1.02]">
              <Image
                src="/media/team-counter.jpg"
                alt={L("ए एन फिश वर्ल्डचे कराड दालन", "The AN Fish World counter in Karad", "ए एन फिश वर्ल्ड की कराड शाखा")}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 560px"
                className="story-photo object-cover"
              />
            </div>
          </div>
        </div>
      </div>

      {/* facts card, overlapping the hero edge */}
      <div className="relative z-10 mx-auto -mt-14 max-w-6xl px-4 sm:-mt-16 sm:px-6 lg:px-12">
        <dl className="grid grid-cols-2 overflow-hidden rounded-3xl bg-white shadow-[0_30px_70px_-35px_rgba(2,17,31,0.55)] ring-1 ring-[#071A24]/6 md:grid-cols-4">
          {facts.map((f, i) => (
            <div key={f.l} className={`flex flex-col-reverse px-4 py-5 text-center sm:py-7 ${i % 2 ? "border-l border-[#071A24]/8" : i ? "md:border-l md:border-[#071A24]/8" : ""} ${i > 1 ? "border-t border-[#071A24]/8 md:border-t-0" : ""}`}>
              <dt className="mt-1 font-marathi-body text-[0.9375rem] text-[#071A24]/65">{f.l}</dt>
              <dd className="font-marathi-display text-3xl font-extrabold !leading-tight text-[#063A63] sm:text-[2.6rem]">{f.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
