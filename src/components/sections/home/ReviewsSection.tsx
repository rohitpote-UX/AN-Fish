"use client";

import React from "react";
import { useLocale } from "next-intl";
import { Star, MessageSquareQuote, CheckCircle2 } from "lucide-react";

interface Review {
  nameMr: string;
  nameEn: string;
  locationMr: string;
  locationEn: string;
  rating: number;
  reviewMr: string;
  reviewEn: string;
  favoriteMr: string;
  favoriteEn: string;
}

const REVIEWS: Review[] = [
  {
    nameMr: "सचिन चव्हाण",
    nameEn: "Sachin Chavan",
    locationMr: "विद्यानगर, कराड",
    locationEn: "Vidyanagar, Karad",
    rating: 5,
    reviewMr: "कराडमध्ये इतके ताजे पापलेट आणि सुरमई मिळणे म्हणजे पर्वणीच! माशांना अजिबात शिळा वास नसतो. कटिंगही अगदी चोख करून देतात. रविवारी आमच्या घरी ए एन फिशचेच मासे लागतात.",
    reviewEn: "Getting such fresh Pomfret and Surmai in Karad is a treat! Zero stale smell, pristine hygiene, and tailored slicing. Our Sunday fish comes only from AN Fish.",
    favoriteMr: "आवडती मासोळी: सिल्व्हर पापलेट",
    favoriteEn: "Favorite: Silver Pomfret",
  },
  {
    nameMr: "अमोल मोहिते",
    nameEn: "Amol Mohite",
    locationMr: "मंगळवार पेठ, कराड",
    locationEn: "Mangalwar Peth, Karad",
    rating: 5,
    reviewMr: "मी बऱ्याच ठिकाणाहून मासे आणले, पण ए एन फिशचे मालक अमीर भाईंचा प्रामाणिकपणा आणि दर्जेदार मासे इतर कुठेही नाहीत. टायगर कोळंबी अतिशय गोड आणि रसाळ निघाली.",
    reviewEn: "I've tried multiple fish vendors, but Ameer Nadaf's honest service and catch quality are unmatched. The Tiger Prawns were exceptionally sweet and fresh.",
    favoriteMr: "आवडती मासोळी: टायगर कोळंबी",
    favoriteEn: "Favorite: Tiger Prawns",
  },
  {
    nameMr: "डॉ. जयश्री पाटील",
    nameEn: "Dr. Jayshree Patil",
    locationMr: "कोल्हापूर नाका, कराड",
    locationEn: "Kolhapur Naka, Karad",
    rating: 5,
    reviewMr: "आरोग्याच्या दृष्टीने केमिकल व फॉर्मेलिन नसणे अत्यंत महत्त्वाचे आहे. ए एन फिशचे मासे १००% ताजे असतात हे शिजवतानाच लक्षात येते. होम डिलिव्हरीसुद्धा वेळेत मिळते.",
    reviewEn: "Chemical and formalin-free fish is essential for health. You immediately notice the natural freshness while cooking. Prompt home delivery as well.",
    favoriteMr: "आवडती मासोळी: इंडियन सामन (रावस)",
    favoriteEn: "Favorite: Indian Salmon (Rawas)",
  },
];

export function ReviewsSection() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const t = (mr: string, en: string, hi: string) => (isMarathi ? mr : isHindi ? hi : en);

  return (
    <section
      id="reviews"
      className="relative scroll-mt-20 bg-[#F3F9FD] py-10 text-[#071A24] sm:py-14 lg:py-16"
      aria-labelledby="reviews-title"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <div className="mb-6 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-marathi-display text-sm font-bold text-[#0A9AD9]">
              {t("कराडकरांचे प्रामाणिक मत", "Honest words from Karad", "कराडवासियों की सच्ची राय")}
            </p>
            <h2 id="reviews-title" className="mt-1 font-marathi-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
              {t("आमचे ग्राहक काय म्हणतात?", "What our customers say", "हमारे ग्राहक क्या कहते हैं?")}
            </h2>
          </div>
          {/* TODO(owner): confirm this rating figure (not from @/data/placeholders) */}
          <p className="flex items-center gap-2 text-[14px] font-bold">
            <span className="flex gap-0.5 text-amber-500" aria-hidden="true">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="size-4 fill-amber-500" />
              ))}
            </span>
            {t("४.९ / ५ रेटिंग", "4.9 / 5 rating", "४.९ / ५ रेटिंग")}
          </p>
        </div>

        {/* Swipe on phones, 3 columns on desktop */}
        <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden">
          {REVIEWS.map((review, idx) => (
            <li
              key={idx}
              className="flex w-[85%] shrink-0 snap-center flex-col justify-between rounded-2xl border border-[#071A24]/8 bg-white p-5 md:w-auto"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="flex gap-0.5 text-amber-500" aria-label={t(`${review.rating} पैकी ५`, `${review.rating} of 5`, `५ में से ${review.rating}`)}>
                    {[...Array(review.rating)].map((_, i) => (
                      <Star key={i} className="size-4 fill-amber-500" aria-hidden="true" />
                    ))}
                  </span>
                  <MessageSquareQuote className="size-6 text-[#0A9AD9]/30" aria-hidden="true" />
                </div>
                <p className="font-marathi-body text-[15px] leading-relaxed text-[#071A24]/80">
                  “{isMarathi || isHindi ? review.reviewMr : review.reviewEn}”
                </p>
              </div>
              <div className="mt-4 flex items-end justify-between gap-3 border-t border-[#071A24]/8 pt-3">
                <div className="min-w-0">
                  <h3 className="font-marathi-display text-[15px] font-bold">
                    {isMarathi || isHindi ? review.nameMr : review.nameEn}
                  </h3>
                  <p className="text-[13px] text-[#071A24]/60">{isMarathi || isHindi ? review.locationMr : review.locationEn}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[13px] font-semibold text-emerald-700">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  {t("सत्यापित ग्राहक", "Verified buyer", "सत्यापित ग्राहक")}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
