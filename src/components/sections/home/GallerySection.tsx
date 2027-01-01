"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { Play, X, ArrowRight, ExternalLink } from "lucide-react";
import { Link } from "@/i18n/routing";
import { REAL_GALLERY_ITEMS, OFFICIAL_PROFILE_INFO, type GalleryMediaItem } from "@/data/galleryData";
import { GalleryPhotos } from "@/components/sections/home/GalleryPhotos";
import { PLACEHOLDERS } from "@/data/placeholders";

/** Two videos on the home page (store counter + cleaning/cutting); the rest are on /journal/media. */
const HOME_VIDEO_IDS = ["karad-outlet-tour", "cutting-mastery"];

export function GallerySection() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const isDeva = isMarathi || isHindi;
  const t = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);

  const videos = HOME_VIDEO_IDS.map((id) => REAL_GALLERY_ITEMS.find((v) => v.id === id)).filter(
    (v): v is GalleryMediaItem => !!v
  );
  const [active, setActive] = useState<GalleryMediaItem | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!active) return;
    videoRef.current?.play().catch(() => {
      /* autoplay blocked: user can press play */
    });
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActive(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  return (
    <section
      id="gallery"
      className="relative scroll-mt-20 bg-white py-10 text-[#071A24] sm:py-14 lg:py-16"
      aria-labelledby="videos-title"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="font-marathi-display text-sm font-bold text-[#0A9AD9]">
              {t("प्रत्यक्ष दालनातून", "Straight from our stores", "सीधे हमारी शाखा से")}
            </p>
            <h2 id="videos-title" className="mt-1 font-marathi-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
              {t("आमची झलक", "See it for yourself", "हमारी झलक")}
            </h2>
          </div>
          <a
            href={OFFICIAL_PROFILE_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-[#071A24]/12 px-4 text-[14px] font-bold text-[#063A63] hover:border-[#0A9AD9]"
          >
            {PLACEHOLDERS.INSTAGRAM_HANDLE}
            <span className="font-medium text-[#071A24]/60">
              · {PLACEHOLDERS.INSTAGRAM_FOLLOWERS} {t("फॉलोअर्स", "followers", "फॉलोअर्स")}
            </span>
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          {videos.map((v) => {
            const title = isDeva ? v.titleMr : v.titleEn;
            return (
              <li key={v.id}>
                <button
                  type="button"
                  onClick={() => setActive(v)}
                  className="group block w-full overflow-hidden rounded-2xl border border-[#071A24]/10 bg-[#02111F] text-left"
                  aria-label={`${t("व्हिडिओ पहा", "Play video", "वीडियो देखें")}: ${title}`}
                >
                  <span className="relative block aspect-video w-full">
                    <Image
                      src={v.thumbnailSrc}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-[#02111F]/85 via-transparent to-transparent" aria-hidden="true" />
                    <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
                      <span className="grid size-14 place-items-center rounded-full bg-white/90 text-[#063A63] shadow-xl">
                        <Play className="size-6 translate-x-0.5 fill-current" />
                      </span>
                    </span>
                    <span className="absolute inset-x-0 bottom-0 p-4">
                      <span className="block font-marathi-display text-base font-bold leading-snug text-white">{title}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-5">
          <Link
            href="/journal/media"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#063A63] px-6 py-3 font-marathi-display text-[15px] font-bold text-white hover:bg-[#0A9AD9]"
          >
            {t("सर्व व्हिडिओ पहा", "See all videos", "सभी वीडियो देखें")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <GalleryPhotos />
      </div>

      {/* Video lightbox */}
      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={isDeva ? active.titleMr : active.titleEn}
          onClick={() => setActive(null)}
        >
          <div className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-[#02111F]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-white">
              <p className="min-w-0 truncate font-marathi-display text-[15px] font-bold">{isDeva ? active.titleMr : active.titleEn}</p>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setActive(null)}
                aria-label={t("बंद करा", "Close", "बंद करें")}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="relative aspect-video w-full bg-black">
              {active.videoSrc ? (
                <video
                  ref={videoRef}
                  src={active.videoSrc}
                  poster={active.thumbnailSrc}
                  controls
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                <Image src={active.thumbnailSrc} alt="" fill className="object-contain" />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
