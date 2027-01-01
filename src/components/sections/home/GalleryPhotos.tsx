"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { GALLERY_PHOTOS } from "@/data/realPhotos";

const FIRST = 8;
const COUNT = GALLERY_PHOTOS.length;

/** Photo grid under the gallery videos. Tap a photo to see it large and move through all of them. */
export function GalleryPhotos() {
  const locale = useLocale();
  const t = (x: { mr: string; en: string; hi: string }) => (locale === "en" ? x.en : locale === "hi" ? x.hi : x.mr);
  const num = (n: number) => (locale === "en" ? String(n) : n.toLocaleString("mr-IN-u-nu-deva"));
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef(0);
  const isOpen = open !== null;

  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal();
  }, [isOpen]);

  const step = (d: number) => setOpen((i) => (i === null ? i : (i + d + COUNT) % COUNT));
  const close = () => dialogRef.current?.close();
  const photo = isOpen ? GALLERY_PHOTOS[open] : null;
  const arrow = "absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white hover:bg-black/80";

  return (
    <div className="mt-10 sm:mt-12">
      <h3 className="font-marathi-display text-xl font-extrabold !leading-tight sm:text-2xl">
        {t({ mr: "आमचे फोटो", en: "Our photos", hi: "हमारी तस्वीरें" })}
      </h3>
      <ul id="gallery-photos" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {GALLERY_PHOTOS.slice(0, all ? COUNT : FIRST).map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group relative block aspect-square w-full overflow-hidden rounded-2xl bg-[#0B2433] text-left"
            >
              <Image src={p.src} alt="" fill sizes="(max-width: 640px) 50vw, 300px" style={{ objectPosition: p.pos }} className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#02111F]/90 to-transparent" />
              <span className="absolute inset-x-3 bottom-3 font-marathi-display text-[15px] font-bold leading-snug text-white sm:text-base">{t(p.name)}</span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-expanded={all}
        aria-controls="gallery-photos"
        onClick={() => setAll(!all)}
        className="mt-5 inline-flex min-h-12 items-center rounded-full border border-[#063A63]/25 px-6 py-3 font-marathi-display text-[15px] font-bold text-[#063A63] hover:border-[#0A9AD9]"
      >
        {all
          ? t({ mr: "कमी फोटो दाखवा", en: "Show fewer photos", hi: "कम तस्वीरें दिखाएं" })
          : t({ mr: `सर्व ${num(COUNT)} फोटो पहा`, en: `See all ${COUNT} photos`, hi: `सभी ${num(COUNT)} तस्वीरें देखें` })}
      </button>

      {photo && (
        <dialog
          ref={dialogRef}
          onClose={() => setOpen(null)}
          onClick={(e) => e.target === e.currentTarget && close()}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
          }}
          aria-label={t(photo.name)}
          className="m-auto w-[min(94vw,640px)] max-w-none overflow-hidden rounded-2xl bg-[#02111F] p-0 text-white backdrop:bg-black/85"
        >
          <div className="flex items-center justify-between gap-3 py-2 pl-4 pr-2">
            <p aria-live="polite" className="min-w-0 truncate font-marathi-display text-base font-bold">
              {t(photo.name)} <span className="ml-1 text-sm font-medium text-white/65">{num(open! + 1)} / {num(COUNT)}</span>
            </p>
            <button type="button" onClick={close} aria-label={t({ mr: "बंद करा", en: "Close", hi: "बंद करें" })} className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20">
              <X className="size-5" />
            </button>
          </div>
          <div className="relative h-[min(75dvh,800px)] bg-black">
            <Image key={photo.id} src={photo.src} alt={t(photo.name)} fill sizes="(max-width: 680px) 94vw, 640px" className="object-contain" />
            <button type="button" onClick={() => step(-1)} aria-label={t({ mr: "मागचा फोटो", en: "Previous photo", hi: "पिछली तस्वीर" })} className={`${arrow} left-2`}>
              <ChevronLeft className="size-6" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label={t({ mr: "पुढचा फोटो", en: "Next photo", hi: "अगली तस्वीर" })} className={`${arrow} right-2`}>
              <ChevronRight className="size-6" />
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
