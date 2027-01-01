"use client";

import React from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { Quote } from "lucide-react";

/** Founder's words: portrait, one pull-quote, then the two short paragraphs. */
export function TrustStatement() {
  const locale = useLocale();
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const display = locale === "en" ? "font-latin-display !leading-[1.15]" : "font-marathi-display !leading-[1.3] [word-spacing:0.06em]";

  return (
    <section id="trust-need" aria-labelledby="trust-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-24 lg:px-12">
      <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <figure className="relative mx-auto w-full max-w-sm lg:max-w-none">
          <div aria-hidden="true" className="absolute -left-4 -top-4 hidden size-40 rounded-3xl bg-[#E9F7FF] sm:block" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-[#E9F7FF] shadow-[0_40px_80px_-45px_rgba(7,26,36,0.7)]">
            <Image src="/media/team/amir-nadaf.webp" alt={L("अमीर नदाफ", "Ameer Nadaf", "अमीर नदाफ")} fill sizes="(max-width: 1024px) 90vw, 460px" className="object-cover" />
          </div>
          <figcaption className="relative mx-4 -mt-12 rounded-2xl bg-white p-4 text-center shadow-[0_20px_45px_-25px_rgba(7,26,36,0.6)] ring-1 ring-[#071A24]/6 sm:mx-8 sm:p-5">
            <span className="block font-marathi-display text-xl font-extrabold !leading-tight text-[#071A24]">{L("अमीर नदाफ", "Ameer Nadaf", "अमीर नदाफ")}</span>
            <span className="mt-1 block text-[0.9375rem] font-semibold text-[#0A7FB8]">{L("मालक व संस्थापक, ए एन फिश", "Owner & Founder, AN Fish", "मालिक व संस्थापक, ए एन फिश")}</span>
          </figcaption>
        </figure>

        <div>
          <h2 id="trust-title" className={`text-balance text-[1.75rem] font-extrabold text-[#071A24] sm:text-4xl lg:text-[2.75rem] ${display}`}>
            {L("केवळ चव नाही, तर विश्वासाची खरी गरज.", "The Need for Trust, Not Just Taste.", "सिर्फ़ स्वाद नहीं, भरोसे की असली ज़रूरत।")}
          </h2>

          <p className="mt-5 font-marathi-body text-base leading-[1.8] text-[#071A24]/75 sm:text-lg">
            {L(
              "पश्चिम महाराष्ट्रात मासे खरेदी करणे म्हणजे अनेक वर्षे केवळ नशिबावर विसंबून राहणे होते. बर्फात मुरलेले शिळे मासे, दुर्गंधी लपवण्यासाठी वापरली जाणारी रसायने आणि वजनातील अनिश्चितता — लोकांना वाटायचे की किनाऱ्यापासून दूर राहिल्यावर हेच भोगावे लागते.",
              "For decades across Western Maharashtra, buying seafood was a game of guesswork. Families accepted heavy odours, harsh preservatives and opaque weighing scales simply because they lived inland rather than on the coast.",
              "पश्चिम महाराष्ट्र में मछली ख़रीदना कई साल सिर्फ़ किस्मत पर निर्भर था। बर्फ़ में पड़ी बासी मछली, बदबू छिपाने वाले रसायन और वज़न की अनिश्चितता — लोगों को लगता था कि किनारे से दूर रहने पर यही सहना पड़ता है।"
            )}
          </p>

          <blockquote className="relative my-7 rounded-3xl bg-gradient-to-br from-[#E9F7FF] to-[#F6FBFE] p-6 sm:my-9 sm:p-8">
            <Quote aria-hidden="true" className="mb-3 size-8 fill-[#0A9AD9] text-[#0A9AD9]" />
            <p className={`text-xl font-bold text-[#063A63] sm:text-2xl lg:text-[1.75rem] ${display}`}>
              {L(
                "स्वतःच्या मुलाबाळांना जो मासा आम्ही खायला घालू, तोच मासा आमच्या ग्राहकांच्या ताटात गेला पाहिजे.",
                "The fish we sell to our customers must be the exact same fish we feed our own children.",
                "जो मछली हम अपने बच्चों को खिलाएं, वही मछली हमारे ग्राहकों की थाली में जानी चाहिए।"
              )}
            </p>
          </blockquote>

          <p className="font-marathi-body text-base leading-[1.8] text-[#071A24]/75 sm:text-lg">
            {L(
              "कराडच्या मलकापूरमध्ये ए एन फिश वर्ल्ड सुरू केले, तेव्हा आमचा हा एकच नियम होता. पहाटे ४:०० चा थेट लिलाव, ०°C लिक्विड आईस आणि आरओ पाण्यात स्वच्छता — आम्ही दाखवून दिले की कराडमध्येही समुद्रासारखा ताजा मासा मिळणे सहज शक्य आहे.",
              "That was our one rule when we started AN Fish World in Malkapur, Karad. Through 4:00 AM harbour auctions, 0°C liquid ice and purified RO water, we showed that Karad can enjoy harbour-fresh fish too.",
              "कराड के मलकापुर में ए एन फिश वर्ल्ड शुरू किया, तब हमारा यही एक नियम था। सुबह ४:०० की सीधी नीलामी, ०°C लिक्विड आइस और आरओ पानी से सफ़ाई — हमने दिखाया कि कराड में भी समुद्र जैसी ताज़ी मछली मिल सकती है।"
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
