"use client";

import React from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { PLACEHOLDERS } from "@/data/placeholders";

/** Neutral head-and-shoulders figure, shown until the person's photo arrives. */
function Silhouette() {
  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full" aria-hidden="true">
      <g fill="#9CCBE4">
        <path d="M10 250c0-52 34-80 90-80s90 28 90 80z" />
        <path d="M78 138h44v38c0 12-10 20-22 20s-22-8-22-20z" fill="#8ABFDB" />
        <path d="M100 48c27 0 42 20 42 48 0 31-19 56-42 56S58 127 58 96c0-28 15-48 42-48z" />
      </g>
      <path d="M56 100c-6-38 14-62 46-62 30 0 48 22 42 60-4-16-10-26-18-30-18 6-40 6-54 0-8 6-13 16-16 32z" fill="#5E9DBF" />
    </svg>
  );
}

/** Management team: photo, name and designation. People and photos live in PLACEHOLDERS.MANAGEMENT. */
export function TeamSection() {
  const locale = useLocale();
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const display = locale === "en" ? "font-latin-display !leading-[1.15]" : "font-marathi-display !leading-[1.3] [word-spacing:0.06em]";

  return (
    <section id="team" aria-labelledby="team-title" className="scroll-mt-20 bg-[#F3F9FD] py-14 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="team-title" className={`text-balance text-[1.75rem] font-extrabold text-[#071A24] sm:text-4xl lg:text-[2.75rem] ${display}`}>
            {L("आमचे व्यवस्थापन मंडळ", "Our Management Team", "हमारा प्रबंधन मंडल")}
          </h2>
          <p className="mt-3 font-marathi-body text-base leading-relaxed text-[#071A24]/75 sm:text-lg">
            {L("ए एन फिश वर्ल्ड चालवणारी माणसे.", "The people who run AN Fish World.", "ए एन फिश वर्ल्ड चलाने वाले लोग।")}
          </p>
        </div>

        {/* flex, not grid: an incomplete last row stays centred */}
        <ul className="mt-9 flex flex-wrap justify-center gap-3 sm:mt-12 sm:gap-6">
          {PLACEHOLDERS.MANAGEMENT.map((m) => {
            const name = L(m.nameMr, m.nameEn, m.nameMr);
            return (
              <li key={m.id} className="group flex w-[calc(50%-0.375rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_48px_-34px_rgba(7,26,36,0.7)] ring-1 ring-[#071A24]/8 sm:w-[calc(33.333%-1rem)] sm:rounded-3xl lg:w-[calc(25%-1.125rem)]">
                <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-[#E9F7FF] to-[#CBE7F6]">
                  {m.photo ? (
                    <Image src={m.photo} alt={name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 290px" className="object-cover object-[50%_20%] transition-transform duration-500 motion-safe:group-hover:scale-[1.03]" />
                  ) : (
                    <Silhouette />
                  )}
                </div>
                <div className="flex-1 p-3.5 text-center sm:p-5">
                  <h3 className="font-marathi-display text-[1.0625rem] font-extrabold !leading-snug text-[#071A24] sm:text-xl">{name}</h3>
                  <p className="mt-1 text-[0.875rem] font-semibold leading-snug text-[#0A6E9C] sm:text-[0.9375rem]">{L(m.roleMr, m.roleEn, m.roleHi)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
