"use client";

import React from "react";
import Image from "next/image";
import { Species } from "@/types";
import { Link } from "@/i18n/routing";
import { SPECIES_PHOTO } from "@/data/realPhotos";
import { PLACEHOLDERS } from "@/data/placeholders";
import { useNearestStore } from "@/components/layout/NearestStore";
import { availabilityText, priceText, type SitePricing } from "@/lib/sitePricingShared";
import { cutsLine, pickLang } from "@/components/sections/catch/fishLabels";
import { ArrowLeft, MapPin, Phone, ShieldCheck } from "lucide-react";

interface SpeciesDetailViewProps {
  species: Species;
  locale: string;
  name: string;
  tasteNotes: string;
  culinaryNotes: string;
  badgeText?: string;
  pricing: SitePricing;
}

const PHONE = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;

export function SpeciesDetailView({
  species,
  locale,
  name,
  tasteNotes,
  culinaryNotes,
  badgeText,
  pricing,
}: SpeciesDetailViewProps) {
  const L = (mr: string, en: string, hi: string) => pickLang(locale, mr, en, hi);
  const isEn = locale === "en";
  const { findNearest, sheet } = useNearestStore();
  const price = priceText(pricing, species.slug, locale);
  const avail = availabilityText(pricing, species.slug, locale);
  const cuts = cutsLine(species.cuts, locale);

  return (
    <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
      {/* Back Link */}
      <Link
        href="/catch"
        className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#6EC6F0] hover:text-white"
      >
        <ArrowLeft className="size-4 text-[#0A9AD9]" />
        <span>{L("सर्व मासळी यादीकडे परत", "Back to all fish", "सभी मछलियों की सूची पर वापस")}</span>
      </Link>

      <div className="rounded-3xl border border-[#6EC6F0]/25 bg-[#02111F]/80 p-6 shadow-2xl backdrop-blur-xl sm:p-12">
        <div className="mb-6 flex flex-wrap items-center gap-2.5">
          {avail && (
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold ${avail.ok ? "bg-emerald-500/90 text-white" : "bg-[#05080C] text-white/85 ring-1 ring-white/15"}`}>
              <span className={`size-2 rounded-full ${avail.ok ? "bg-white" : "bg-red-400"}`} />
              {avail.text}
            </span>
          )}
          {badgeText && (
            <span className="rounded-full border border-[#0A9AD9]/40 bg-[#0A9AD9]/20 px-3.5 py-1.5 text-sm font-semibold text-white">
              {badgeText}
            </span>
          )}
        </div>

        <div className="grid items-center gap-8 sm:grid-cols-[1fr_auto]">
          <div>
            {/* Single H1 Landmark */}
            <h1 className={`${isEn ? "font-latin-display" : "font-marathi-display"} text-3xl font-black leading-tight text-white sm:text-5xl`}>
              {name}
            </h1>
            {species.scientificName && (
              <div className="mt-1 text-sm italic text-white/50">{species.scientificName}</div>
            )}

            {/* Today's price (live, from the stores' stock sheet) */}
            <div className="mt-6">
              <div className="text-sm font-semibold text-white/55">{L("आजचा भाव", "Today's price", "आज का भाव")}</div>
              <div className="mt-1 text-3xl font-black text-[#6EC6F0]">{price.text}</div>
              {price.live && pricing.updatedAt && (
                <div className="mt-1 text-[0.8125rem] text-white/50">
                  {L(`आज ${pricing.updatedAt} वाजता अपडेट`, `Updated today at ${pricing.updatedAt}`, `आज ${pricing.updatedAt} बजे अपडेट`)}
                </div>
              )}
            </div>
          </div>
          {species.image && (
            <div className="relative mx-auto aspect-square w-48 sm:w-56">
              <Image src={species.image} alt={name} fill sizes="224px" className="object-contain" />
            </div>
          )}
        </div>

        {/* The brand's own photo of this fish */}
        {SPECIES_PHOTO[species.slug] && (
          <figure className="mt-8">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#0B2433] sm:aspect-[16/9]">
              <Image src={SPECIES_PHOTO[species.slug]} alt={name} fill sizes="(max-width: 896px) 90vw, 780px" className="object-cover" />
            </div>
            <figcaption className="mt-2 text-sm text-white/65">{L("ए एन फिश वर्ल्डमधला खरा फोटो", "Real photo from AN Fish World", "ए एन फिश वर्ल्ड की असली तस्वीर")}</figcaption>
          </figure>
        )}

        {/* Taste Profile */}
        <div className="mt-8 space-y-3">
          <h2 className="text-lg font-bold text-white">
            {L("चव आणि वैशिष्ट्ये", "Flavour & notes", "स्वाद और खासियत")}
          </h2>
          <p className="text-base leading-relaxed text-white/85">{tasteNotes}</p>
        </div>

        {/* Culinary Pairing */}
        <div className="mt-6 rounded-xl border border-[#0A9AD9]/30 bg-[#063A63]/30 p-4 text-base text-[#E9F7FF]">
          <span className="font-bold text-[#6EC6F0]">{L("कशासाठी उत्तम: ", "Best for: ", "किसके लिए बढ़िया: ")}</span>
          <span>{culinaryNotes}</span>
        </div>

        {/* Cuts available (info only — fish is bought at the store) */}
        {cuts && (
          <div className="mt-6 border-t border-white/10 pt-6">
            <h2 className="text-base font-bold text-white">{L("कोणते कटिंग मिळते", "Cuts available", "कौन सी कटिंग मिलती है")}</h2>
            <p className="mt-2 text-base text-white/80">{cuts}</p>
            <p className="mt-1 text-[0.8125rem] text-white/50">
              {L("दालनात आपल्या आवडीनुसार कापून मिळते.", "Cut to your liking at the store.", "दुकान पर आपकी पसंद से काटकर मिलती है।")}
            </p>
          </div>
        )}

        {/* Visit or call */}
        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-white/10 pt-6">
          <button
            type="button"
            onClick={findNearest}
            className="flex min-h-12 min-w-[200px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-[#0A9AD9] px-6 text-base font-bold text-white shadow-[0_0_20px_rgba(10,154,217,0.4)] transition-colors hover:bg-[#6EC6F0] hover:text-[#05080C]"
          >
            <MapPin className="size-5" />
            <span>{L("जवळचे दालन पहा", "Find nearest store", "नज़दीकी दुकान देखें")}</span>
          </button>
          <a
            href={`tel:${PHONE.replace(/[^0-9+]/g, "")}`}
            className="flex min-h-12 items-center gap-2 rounded-xl border border-[#6EC6F0]/40 bg-[#02111F] px-6 text-base font-bold text-white transition-colors hover:border-[#6EC6F0]"
          >
            <Phone className="size-5 text-[#6EC6F0]" />
            <span>{L("कॉल करा", "Call us", "कॉल करें")}</span>
          </a>
        </div>

        {/* Assurance Note */}
        <div className="mt-8 flex items-center gap-3 text-[0.8125rem] text-white/60">
          <ShieldCheck className="size-4 shrink-0 text-[#0A9AD9]" />
          <span>{L("शीतसाखळीत ताजी • पहाटेच्या आवकेतून निवड • फॉर्मेलिनमुक्त", "Kept in cold chain • picked from the dawn catch • formalin-free", "कोल्ड चेन में ताज़ा • सुबह की आवक से चयन • फॉर्मेलिन मुक्त")}</span>
        </div>
      </div>
      {sheet}
    </article>
  );
}
