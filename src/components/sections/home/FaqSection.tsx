"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import { HelpCircle, ChevronDown } from "lucide-react";

interface FaqItem {
  qMr: string;
  qHi: string;
  qEn: string;
  aMr: string;
  aHi: string;
  aEn: string;
}

const FAQ_LIST: FaqItem[] = [
  {
    qMr: "मासे किती ताजे असतात आणि ते कुठून आणले जातात?",
    qHi: "मछलियां कितनी ताजी होती हैं और उन्हें कहाँ से लाया जाता है?",
    qEn: "How fresh are the fish and where are they sourced from?",
    aMr: "आमची सर्व सागरी मासोळी दररोज पहाटे ४:०० वाजता रत्नागिरी आणि मालवणच्या बंदरात प्रत्यक्ष लिलावातून निवडली जाते. ती ०°C लिक्विड आईस स्लरीमध्ये वाहून कराडमध्ये आणली जाते, त्यामुळे माशाचा मूळ टवटवीतपणा आणि नैसर्गिक गोड चव अखंड राहते.",
    aHi: "हमारी सभी समुद्री मछलियां प्रतिदिन सुबह ४:०० बजे रत्नागिरी और मालवण बंदरगाहों पर प्रत्यक्ष नीलामी से चुनी जाती हैं। वे ०°C लिक्विड आइस स्लरी में सुरक्षित कराड लाई जाती हैं, जिससे मछली की असली ताजगी व प्राकृतिक स्वाद बना रहता है।",
    aEn: "All our sea catch is directly hand-selected at 4:00 AM coastal harbour auctions across Ratnagiri and Malvan, chilled in 0°C liquid ice slurry, and transported fresh to Karad daily.",
  },
  {
    qMr: "कटिंग आणि स्वच्छतेचे वेगळे पैसे द्यावे लागतात का?",
    qHi: "क्या कटिंग और सफाई के लिए अतिरिक्त पैसे देने होते हैं?",
    qEn: "Do you charge extra for cleaning and customized slicing?",
    aMr: "नाही, अजिबात नाही! आमच्या कराड दालनात शुद्ध आरओ (RO) पाण्याने मासे स्वच्छ धुवून, खवले व घाण काढून तुमच्या आवडीनुसार (उदा. तवा फ्राय स्टेक्स, कालवण कट, बोनलेस तुकडे किंवा अखंड साफ) १००% मोफत कापून दिले जातात.",
    aHi: "नहीं, बिल्कुल नहीं! हमारे कराड स्टोर में शुद्ध आरओ (RO) पानी से मछलियों को धोकर आपकी पसंद अनुसार (तवा फ्राई, करी कट, बोनलेस या साफ साबुत) १००% मुफ्त काटकर दिया जाता है।",
    aEn: "No, never! Slicing and RO-water cleaning (fry steaks, curry cuts, whole cleaned, or boneless fillets) are completely complimentary.",
  },
  {
    qMr: "माशांवर कोणतेही केमिकल किंवा फॉर्मेलिन लावले जाते का?",
    qHi: "क्या मछलियों पर कोई केमिकल या फॉर्मेलिन लगाया जाता है?",
    qEn: "Are the fish treated with chemicals or formalin preservatives?",
    aMr: "बिलकूल नाही! ए एन फिश वर्ल्डचा सर्वात महत्त्वाचा नियम म्हणजे 'शून्य केमिकल'. आम्ही मासे टिकवण्यासाठी कोणतेही फॉर्मेलिन किंवा अमोनिया वापरत नाही. आमच्या माशांना रासायनिक वास नसतो आणि ते लहान मुले व वृद्धांच्या आरोग्यासाठी १००% सुरक्षित असतात.",
    aHi: "बिल्कुल नहीं! ए एन फिश वर्ल्ड का सबसे अहम नियम है 'शून्य केमिकल'। हम मछली सुरक्षित रखने के लिए किसी भी फॉर्मेलिन या अमोनिया का उपयोग नहीं करते। हमारे उत्पाद बच्चों और बुजुर्गों के स्वास्थ्य के लिए १००% सुरक्षित हैं।",
    aEn: "Strictly zero! We maintain a 100% formalin and ammonia-free guarantee. Preserved solely on food-grade natural liquid ice.",
  },
  {
    qMr: "वेबसाइटवरून मासे ऑर्डर करता येतात का?",
    qHi: "क्या वेबसाइट से मछली ऑर्डर कर सकते हैं?",
    qEn: "Can I order fish on the website?",
    aMr: "सध्या वेबसाइटवरून माशांची ऑर्डर घेतली जात नाही. आपल्या जवळच्या दालनात या आणि ताजी मासोळी स्वतः निवडा, किंवा आजची आवक व भाव विचारण्यासाठी दालनाला फोन करा.",
    aHi: "फिलहाल वेबसाइट से मछली का ऑर्डर नहीं लिया जाता। अपनी नजदीकी शाखा पर आएं और ताजी मछली खुद चुनें, या आज की आवक व भाव पूछने के लिए शाखा को फोन करें।",
    aEn: "Not at the moment — we don't take fish orders online. Visit your nearest store and pick your fish yourself, or call the store to ask about today's catch and prices.",
  },
  {
    qMr: "दालनाच्या वेळा काय आहेत?",
    qHi: "शाखा का समय क्या है?",
    qEn: "What are the store timings?",
    aMr: "प्रत्येक दालनाच्या वेळा थोड्या वेगळ्या असू शकतात — 'सर्व दालने' पानावर आपल्या दालनाची वेळ पहा किंवा फोन करून खात्री करा. रविवारी मागणी जास्त असल्याने पापलेट व सुरमई लवकर संपतात, त्यामुळे सकाळी लवकर यावे.",
    aHi: "हर शाखा का समय थोड़ा अलग हो सकता है — 'सभी शाखाएं' पेज पर अपनी शाखा का समय देखें या फोन करके पुष्टि करें। रविवार को मांग ज़्यादा होने से पापलेट व सुरमई जल्दी खत्म होते हैं, इसलिए सुबह जल्दी आएं।",
    aEn: "Timings vary a little by store — check your store on the 'All stores' page or call to confirm. Pomfret and Surmai sell out early on Sundays, so come early.",
  },
];

export function FaqSection() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section
      id="faq"
      className="relative scroll-mt-20 bg-white py-10 text-[#071A24] sm:py-14 lg:py-16"
      aria-label="Frequently Asked Questions"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-12">
        {/* Section Header */}
        <div className="mb-6 max-w-2xl sm:mb-8">
          <p className="inline-flex items-center gap-1.5 font-marathi-display text-sm font-bold text-[#0A9AD9]">
            <HelpCircle className="size-4" aria-hidden="true" />
            {isMarathi ? "शंका व उत्तरे" : isHindi ? "सवाल और जवाब" : "Got questions?"}
          </p>

          <h2 className="mt-1 font-marathi-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
            {isMarathi ? "वारंवार विचारले जाणारे प्रश्न" : isHindi ? "अक्सर पूछे जाने वाले सवाल" : "Frequently Asked Questions"}
          </h2>

        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {FAQ_LIST.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className={`overflow-hidden rounded-2xl border transition-all duration-200 ${isOpen ? "border-[#0A9AD9]/35 bg-white shadow-[0_18px_40px_-28px_rgba(7,26,36,0.5)]" : "border-[#071A24]/8 bg-[#F8FAFC]"}`}
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  aria-expanded={isOpen}
                  className="flex min-h-14 w-full items-center p-4 sm:p-5 text-left justify-between gap-4 cursor-pointer hover:text-[#0A9AD9] transition-colors"
                >
                  <span className="text-base font-bold font-marathi-display text-[#071A24] sm:text-lg">
                    {isMarathi ? faq.qMr : isHindi ? faq.qHi : faq.qEn}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-transform duration-300 ${
                      isOpen ? "rotate-180 border-transparent bg-[#0A9AD9] text-white" : "border-[#071A24]/10 bg-white text-[#071A24]"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-1 text-[15px] sm:text-base text-[#071A24]/75 font-marathi-body leading-relaxed">
                    {isMarathi ? faq.aMr : isHindi ? faq.aHi : faq.aEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
