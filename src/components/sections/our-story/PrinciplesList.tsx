"use client";

import React from "react";
import { useLocale } from "next-intl";
import { Sparkles, Scale, Droplet, MapPin, Heart } from "lucide-react";

interface Principle {
  num: string;
  titleEn: string;
  titleMr: string;
  descEn: string;
  descMr: string;
  titleHi: string;
  descHi: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRINCIPLES: Principle[] = [
  {
    num: "01",
    titleEn: "Fresh First",
    titleMr: "ताजेपणा प्रथम आणि सर्वात आधी",
    descEn: "If it didn't land at coastal harbours this morning, it doesn't cross our counters. No day-old catch, no compromises on ocean vibrancy.",
    descMr: "आज पहाटेच्या लिलावातून आलेली नसेल, तर ती मासोळी आमच्या दालनात प्रवेश करत नाही. शिळा साठा किंवा कालचा माल ठेवण्यास पूर्ण बंदी.",
    titleHi: "सबसे पहले ताज़गी",
    descHi: "आज सुबह की नीलामी से न आई मछली हमारी शाखा में नहीं आती। बासी स्टॉक या कल का माल रखना पूरी तरह मना है।",
    icon: Sparkles,
  },
  {
    num: "02",
    titleEn: "Honest Weight",
    titleMr: "चोख डिजिटल वजन, पारदर्शक व्यवहार",
    descEn: "Digital accuracy on every scale down to the single gram. No hidden ice weight, no rounding errors. What you see is what you pay.",
    descMr: "प्रत्येक काट्यावर डिजिटल अचूकता. बर्फाचे छुपे वजन नाही की वजनात गडबड नाही. जे काट्यावर दिसते, तेच तुमच्या बिलात येते.",
    titleHi: "सही डिजिटल वज़न, पारदर्शी व्यवहार",
    descHi: "हर काँटे पर डिजिटल सटीकता। बर्फ़ का छिपा वज़न नहीं। जो काँटे पर दिखता है, वही बिल में आता है।",
    icon: Scale,
  },
  {
    num: "03",
    titleEn: "Clean by Design",
    titleMr: "रचनेतूनच स्वच्छतेची हमी",
    descEn: "Purified RO water washes only, sanitized stainless steel tables, and complimentary cuts tailored to your recipe while you watch.",
    descMr: "फक्त शुद्ध आरओ पाण्याचा वापर, निर्जंतुक स्टेनलेस स्टील कटिंग टेबल आणि तुमच्या डोळ्यांसमोर मोफत व चोख कटिंग.",
    titleHi: "सफ़ाई हमारी आदत",
    descHi: "सिर्फ़ शुद्ध आरओ पानी, साफ़ स्टेनलेस स्टील कटिंग टेबल और आपकी आँखों के सामने मुफ़्त कटिंग।",
    icon: Droplet,
  },
  {
    num: "04",
    titleEn: "Every Branch, Same Care",
    titleMr: "प्रत्येक दालनात तीच आपुलकी व गुणवत्ता",
    descEn: "From our Karad Malkapur flagship to Patan Mhavashi and Ishwarpur, the exact same 0°C cold chain and standards protect your family dinner.",
    descMr: "कराड मलकापूर, पाटण म्हावशी आणि ईश्वरपूर — सर्व दालनांत तीच अखंड ०°C शीतसाखळी आणि समान आदरातिथ्य.",
    titleHi: "हर शाखा में वही देखभाल",
    descHi: "कराड मलकापुर, पाटण म्हावशी और ईश्वरपुर — हर शाखा में वही ०°C कोल्ड चेन और वही अपनापन।",
    icon: MapPin,
  },
  {
    num: "05",
    titleEn: "Family Always",
    titleMr: "ग्राहक नव्हे, आमचा लाडका परिवार",
    descEn: "We select and prepare fish with the reverence of shopping for our own children and elders. ‘आमच्या लाडक्या ग्राहकांची लाडकी फिश कंपनी.’",
    descMr: "आम्ही प्रत्येक ग्राहकाचा मासा स्वतःच्या मुलाबाळांसाठी आणि आईवडिलांसाठी खरेदी करतो तितक्याच आत्मीयतेने निवडतो. आमच्या लाडक्या ग्राहकांची लाडकी फिश कंपनी.",
    titleHi: "ग्राहक नहीं, हमारा परिवार",
    descHi: "हर ग्राहक की मछली हम उतने ही अपनेपन से चुनते हैं, जितने अपने बच्चों और माता-पिता के लिए।",
    icon: Heart,
  },
];

export function PrinciplesList() {
  const locale = useLocale();
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const display = locale === "en" ? "font-latin-display !leading-[1.15]" : "font-marathi-display !leading-[1.3] [word-spacing:0.06em]";

  return (
    <section id="principles" aria-labelledby="principles-title" className="relative overflow-hidden bg-[#02111F] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-[#0A9AD9]/15 blur-[110px]" />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-24 lg:px-12">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2 id="principles-title" className={`max-w-2xl text-balance text-[1.75rem] font-extrabold sm:text-4xl lg:text-[2.75rem] ${display}`}>
            {L("ज्या तत्त्वांवर आमचा प्रत्येक दिवस उभा आहे.", "The Five Rules We Never Break.", "जिन उसूलों पर हमारा हर दिन खड़ा है।")}
          </h2>
          <p className="max-w-md font-marathi-body text-base leading-relaxed text-white/70 sm:text-lg">
            {L(
              "व्यवसाय वाढेल, दालने वाढतील; पण या पाच मूल्यांवर कधीही कोणतीही तडजोड होणार नाही.",
              "Stores will multiply and seasons will turn; these five values stay the same.",
              "व्यवसाय बढ़ेगा, शाखाएं बढ़ेंगी; पर इन पाँच मूल्यों पर कभी समझौता नहीं होगा।"
            )}
          </p>
        </div>

        {/* 2 wide cards, then 3 */}
        <ol className="mt-8 grid gap-3 sm:mt-12 sm:gap-5 md:grid-cols-6">
          {PRINCIPLES.map((p, i) => {
            const Icon = p.icon;
            return (
              <li
                key={p.num}
                className={`group flex gap-4 rounded-3xl border border-white/10 bg-white/[0.05] p-5 transition-colors duration-300 hover:border-[#6EC6F0]/50 hover:bg-white/[0.08] md:flex-col md:gap-0 md:p-7 ${
                  i < 2 ? "md:col-span-3" : i === 4 ? "md:col-span-6 lg:col-span-2" : "md:col-span-3 lg:col-span-2"
                }`}
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#0A9AD9] to-[#0A6FA8] shadow-[0_14px_28px_-14px_rgba(10,154,217,0.9)] md:mb-6">
                  <Icon className="size-6 text-white" />
                </span>
                <div>
                  <h3 className={`text-lg font-bold sm:text-[1.375rem] ${display}`}>{L(p.titleMr, p.titleEn, p.titleHi)}</h3>
                  <p className="mt-1.5 font-marathi-body text-[0.9375rem] leading-relaxed text-white/70 sm:text-base">{L(p.descMr, p.descEn, p.descHi)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
