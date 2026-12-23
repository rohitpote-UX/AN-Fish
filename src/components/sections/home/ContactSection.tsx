"use client";

import React from "react";
import { useLocale } from "next-intl";
import { MapPin, Phone, Clock, Navigation, Store, ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { PLACEHOLDERS } from "@/data/placeholders";
import { useNearestStore } from "@/components/layout/NearestStore";

/** «भेट द्या किंवा कॉल करा» — the home page's closing block. Visit or call only; no ordering. */
export function ContactSection() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const t = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);
  const { findNearest, sheet } = useNearestStore();

  const phone = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;
  const phoneTel = phone.replace(/[^0-9+]/g, "");

  return (
    <section
      id="contact"
      className="relative scroll-mt-20 bg-[#F3F9FD] py-10 text-[#071A24] sm:py-14 lg:py-16"
      aria-labelledby="contact-title"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <p className="font-marathi-display text-sm font-bold text-[#0A9AD9]">
              {t("भेट द्या किंवा कॉल करा", "Visit or call", "पधारें या कॉल करें")}
            </p>
            <h2 id="contact-title" className="mt-1 font-marathi-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
              {t("आमच्यापर्यंत कसे पोहोचाल?", "How to reach us", "हम तक कैसे पहुंचें?")}
            </h2>

            <ul className="mt-5 space-y-3">
              <li className="flex items-start gap-3 rounded-2xl border border-[#071A24]/8 bg-white p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0A9AD9]/10 text-[#0A9AD9]">
                  <MapPin className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-marathi-display text-base font-bold">{t("मुख्य दालन", "Main store", "मुख्य शाखा")}</h3>
                  <p className="text-[15px] leading-snug text-[#071A24]/75">
                    {isMarathi || isHindi ? PLACEHOLDERS.STORE_ADDRESS_KARAD : PLACEHOLDERS.STORE_ADDRESS_KARAD_EN}
                  </p>
                  {PLACEHOLDERS.STORE_LANDMARK && (
                    <p className="text-[13px] text-[#071A24]/60">
                      {t("जवळ", "Landmark", "नजदीक")}: {PLACEHOLDERS.STORE_LANDMARK}
                    </p>
                  )}
                  <a
                    href={PLACEHOLDERS.GOOGLE_MAPS_EMBED_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-bold text-[#0A9AD9] hover:underline"
                  >
                    <Navigation className="size-4" aria-hidden="true" />
                    {t("नकाशात दिशा पहा", "Get directions", "नक्शे में दिशा देखें")}
                  </a>
                </div>
              </li>
              {(isMarathi || isHindi) && (
                <li className="flex items-start gap-3 rounded-2xl border border-[#071A24]/8 bg-white p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0A9AD9]/10 text-[#0A9AD9]">
                    <Clock className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-marathi-display text-base font-bold">{isMarathi ? "वेळ (दररोज)" : "समय (रोज़)"}</h3>
                    <p className="text-[15px] leading-snug text-[#071A24]/75">{PLACEHOLDERS.DAILY_HOURS}</p>
                  </div>
                </li>
              )}
            </ul>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={findNearest}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0A9AD9] px-4 py-3 font-marathi-display text-[15px] font-bold text-white hover:bg-[#063A63]"
              >
                <Store className="size-4 shrink-0" aria-hidden="true" />
                {t("जवळचे दालन पहा", "Nearest store", "पास की शाखा")}
              </button>
              <a
                href={`tel:${phoneTel}`}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#063A63] px-4 py-3 font-marathi-display text-[15px] font-bold text-white hover:bg-[#02111F]"
              >
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                {t("कॉल करा", "Call", "कॉल करें")}
              </a>
            </div>
            {sheet}
            <Link
              href="/branches"
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-bold text-[#063A63] hover:text-[#0A9AD9]"
            >
              {t("सर्व दालनांचे पत्ते व वेळा", "All store addresses & timings", "सभी शाखाओं के पते व समय")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Map embed: desktop only (phones use the directions link / nearest store) */}
          <div className="relative hidden min-h-[380px] overflow-hidden rounded-3xl border border-[#071A24]/10 bg-white shadow-xl lg:col-span-7 lg:block">
            <iframe
              title={t("कराड नकाशा", "Karad map", "कराड नक्शा")}
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d60980.99967923485!2d74.1485601262796!3d17.289659353177656!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bc18260a92d2459%3A0x6b4fb24e65d83637!2sKarad%2C%20Maharashtra!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
              className="absolute inset-0 h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
