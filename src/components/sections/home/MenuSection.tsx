"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { FISH_CATALOG, FishItem } from "@/data/fishCatalog";
import { PLACEHOLDERS } from "@/data/placeholders";
import { Sparkles, MessageCircle, Utensils, Check, ArrowRight } from "lucide-react";

type CategoryFilter = "all" | "sea" | "river" | "shellfish" | "cuts";

export function MenuSection() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  const [selectedFilter, setSelectedFilter] = useState<CategoryFilter>("all");

  const filterTabs = [
    { id: "all" as CategoryFilter, labelMr: "सर्व मासोळी (All)", labelHi: "सभी मछलियां (All)", labelEn: "All Varieties" },
    { id: "sea" as CategoryFilter, labelMr: "सागरी मासे (Sea Fish)", labelHi: "समुद्री मछली (Sea Fish)", labelEn: "Sea Catch" },
    { id: "river" as CategoryFilter, labelMr: "गोड्या पाण्यातील (River)", labelHi: "मीठे पानी की (River)", labelEn: "Freshwater River" },
    { id: "shellfish" as CategoryFilter, labelMr: "कोळंबी व खेकडे (Shellfish)", labelHi: "झींगा व केकड़ा (Shellfish)", labelEn: "Prawns & Crabs" },
    { id: "cuts" as CategoryFilter, labelMr: "स्पेशल कट्स (Ready Cuts)", labelHi: "स्पेशल कट्स (Ready Cuts)", labelEn: "Kitchen Ready Cuts" },
  ];

  const filteredItems = FISH_CATALOG.filter((item) => {
    if (selectedFilter === "all") return true;
    if (selectedFilter === "cuts") {
      return item.cuts.includes("fry") || item.cuts.includes("fillet");
    }
    return item.category === selectedFilter;
  });

  const cleanPhone = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || PLACEHOLDERS.WHATSAPP_NUMBER).replace(
    /[^0-9]/g,
    ""
  );

  const getOrderWhatsAppUrl = (fish: FishItem) => {
    const text = isMarathi
      ? `नमस्कार AN Fish World कराड, मला ताजी मासोळी मेनूमधून "${fish.marathiName}" ऑर्डर करायची आहे. कृपया आजचा दर आणि डिलिव्हरी वेळ सांगा.`
      : isHindi
      ? `नमस्ते AN Fish World कराड, मुझे ताजी मछली मेनू से "${fish.marathiName}" ऑर्डर करनी है। कृपया आज का भाव और डिलीवरी समय बताएं।`
      : `Hello AN Fish World Karad, I would like to order "${fish.scientificName}" from your fresh fish catalog. Please confirm price and delivery.`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  const getFishImage = (id: string) => {
    switch (id) {
      case "paplet":
        return "/media/hero/pomfret-free.webp";
      case "surmai":
        return "/media/hero/surmai-free.webp";
      case "rawas":
        return "/media/hero/rawas-free.webp";
      case "kolambi-tiger":
        return "/media/hero/prawns-free.webp";
      case "bangda":
        return "/media/hero/bangda-free.webp";
      case "rohu":
        return "/media/hero/rohu-free.webp";
      case "catla":
        return "/media/hero/catla-free.webp";
      case "jitada":
        return "/media/hero/jitada-free.webp";
      case "crab":
        return "/media/hero/crab-free.webp";
      default:
        return "/media/hero/pomfret-free.webp";
    }
  };

  const getCutLabels = (cuts: FishItem["cuts"]) => {
    const cutMap: Record<string, { mr: string; hi: string; en: string }> = {
      fry: { mr: "तवा फ्राय", hi: "तवा फ्राई", en: "Fry Cut" },
      curry: { mr: "कालवण / करी", hi: "करी कट", en: "Curry Cut" },
      wholeCleaned: { mr: "अखंड स्वच्छ", hi: "साफ साबुत", en: "Whole Cleaned" },
      fillet: { mr: "फिलेट", hi: "फिलेट", en: "Fillet" },
      boneless: { mr: "बोनलेस", hi: "बोनलेस", en: "Boneless" },
    };
    return cuts.map((c) => (isMarathi ? cutMap[c]?.mr || c : isHindi ? cutMap[c]?.hi || c : cutMap[c]?.en || c));
  };

  return (
    <section
      id="menu"
      className="relative py-12 lg:py-16 bg-[#F8FAFC] text-[#071A24] overflow-hidden scroll-mt-20 border-b border-[#071A24]/08"
      aria-label="Fresh Fish Menu and Catalog"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 lg:mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EBF8FF] border border-[#0B9DD8]/30 text-xs font-bold text-[#0B9DD8] uppercase tracking-wider">
            <Utensils className="w-3.5 h-3.5 text-[#0B9DD8]" />
            <span>
              {isMarathi
                ? "दैनिक ताजी आवक व दरपत्रक"
                : isHindi
                ? "दैनिक ताजी आवक व दर सूची"
                : "Daily Fresh Catch & Price Guide"}
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight font-marathi-display text-[#071A24]">
            {isMarathi ? "आमचे स्पेशल मेनू" : isHindi ? "हमारा स्पेशल मेनू" : "Our Fresh Fish Menu"}
          </h2>

          <p className="text-sm sm:text-base text-[#071A24]/75 font-marathi-body leading-relaxed">
            {isMarathi
              ? "रोजची ताजी मासोळी, योग्य कटिंग आणि स्वच्छतेची १००% हमी. आपल्या आवडीनुसार निवडा आणि एका क्लिकवर ऑर्डर करा."
              : isHindi
              ? "दैनिक ताजी आवक, उचित कटिंग और स्वच्छता की १००% गारंटी। अपनी पसंद अनुसार चुनें और एक क्लिक में ऑर्डर करें।"
              : "Daily harbour arrivals with complimentary custom cutting and zero chemical preservation. Choose below to order."}
          </p>
        </div>

        {/* Filter Category Tabs (Hotel Atithi Karad Interface Style) */}
        <div className="-mx-4 mb-6 flex snap-x items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mb-8 sm:flex-wrap sm:justify-center sm:gap-3 sm:overflow-visible sm:px-0">
          {filterTabs.map((tab) => {
            const isActive = selectedFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedFilter(tab.id)}
                className={`shrink-0 snap-start whitespace-nowrap px-4 sm:px-5 py-2.5 rounded-full text-[13px] sm:text-sm font-bold tracking-tight transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-[#0A9AD9] text-white shadow-md shadow-[#0A9AD9]/25 scale-105"
                    : "bg-white text-[#071A24]/70 border border-[#071A24]/10 hover:border-[#0A9AD9] hover:text-[#0A9AD9]"
                }`}
              >
                {isMarathi ? tab.labelMr : isHindi ? tab.labelHi : tab.labelEn}
              </button>
            );
          })}
        </div>

        {/* Menu Cards Grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {filteredItems.map((fish) => {
            const imageSrc = getFishImage(fish.id);
            const cuts = getCutLabels(fish.cuts);

            return (
              <div
                key={fish.id}
                className="bg-white rounded-2xl border border-[#071A24]/10 hover:border-[#0A9AD9] p-2.5 sm:p-5 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1"
              >
                <div>
                  {/* Card Top: Category Badge + Omega Rating */}
                  <div className="mb-3 hidden items-center justify-between gap-2 sm:flex">
                    <span className="text-[0.72rem] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#EBF8FF] text-[#0A9AD9] border border-[#0A9AD9]/20">
                      {fish.category === "sea"
                        ? isMarathi ? "सागरी मासा" : isHindi ? "समुद्री मछली" : "Sea Catch"
                        : fish.category === "river"
                        ? isMarathi ? "गोड्या पाण्यातील" : isHindi ? "मीठे पानी की" : "River Catch"
                        : isMarathi ? "कोळंबी / कवचधारी" : isHindi ? "झींगा / क्रस्टेशियन" : "Shellfish"}
                    </span>

                    <span className="text-[0.72rem] text-emerald-600 font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      {isMarathi ? "ताजी आवक" : isHindi ? "ताजी आवक" : "Fresh Arrival"}
                    </span>
                  </div>

                  {/* Fish Visual Image - Enhanced Size, Soft Rounded Corners & Premium Showcase Style */}
                  <div className="relative w-full aspect-square sm:aspect-auto sm:h-56 md:h-60 rounded-xl sm:rounded-2xl overflow-hidden bg-gradient-to-b from-[#F0F9FF] to-[#E2F2FE] border border-[#0A9AD9]/20 shadow-xs group-hover:border-[#0A9AD9]/50 group-hover:shadow-md transition-all duration-300 mb-2.5 sm:mb-4 flex items-center justify-center">
                    <Image
                      src={imageSrc}
                      alt={fish.marathiName}
                      fill
                      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover object-center w-full h-full rounded-2xl group-hover:scale-108 transition-transform duration-500 ease-out drop-shadow-sm"
                    />
                  </div>

                  {/* Title & Scientific Info */}
                  <div className="space-y-1">
                    <h3 className="text-[15px] leading-snug sm:text-xl font-bold font-marathi-display text-[#071A24] group-hover:text-[#0A9AD9] transition-colors">
                      {fish.marathiName}
                    </h3>
                    <p className="hidden text-xs text-[#071A24]/50 italic sm:block">
                      {fish.scientificName}
                    </p>
                  </div>

                  {/* Available Cuts */}
                  <div className="mt-3 hidden border-t border-[#071A24]/08 pt-3 sm:block">
                    <span className="text-[0.68rem] uppercase font-bold text-[#071A24]/50 block mb-1.5">
                      {isMarathi ? "उपलब्ध कटिंग पद्धती:" : isHindi ? "उपलब्ध कटिंग प्रकार:" : "Available Cuts:"}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {cuts.map((cut, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[0.72rem] font-medium text-[#071A24]/80"
                        >
                          {cut}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Area: Pricing + 1-Click Order Button */}
                <div className="mt-2.5 flex flex-col gap-2 pt-1 sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:border-t sm:border-[#071A24]/08 sm:pt-4">
                  <div>
                    <span className="block text-[0.68rem] text-[#071A24]/50 font-semibold uppercase">
                      {isMarathi ? "दैनिक दर" : isHindi ? "दैनिक भाव" : "Daily Rate"}
                    </span>
                    <span className="text-[17px] sm:text-base font-extrabold text-[#071A24] tabular-nums">
                      {fish.price}
                    </span>
                    <span className="hidden text-[0.65rem] text-[#071A24]/60 sm:block">
                      {isMarathi
                        ? `किमान: ${fish.minOrderWeight}`
                        : isHindi
                        ? `न्यूनतम: ${fish.minOrderWeight}`
                        : `Min: ${fish.minOrderWeight}`}
                    </span>
                  </div>

                  <a
                    href={getOrderWhatsAppUrl(fish)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 !min-h-0 w-full items-center justify-center gap-2 rounded-xl bg-[#0A9AD9] px-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all duration-200 hover:bg-[#071A24] hover:shadow-md active:scale-95 cursor-pointer sm:h-auto sm:w-auto sm:px-4 sm:py-2.5"
                    aria-label={`Order ${fish.marathiName} on WhatsApp`}
                  >
                    <MessageCircle className="w-3.5 h-3.5 fill-current" />
                    <span>{isMarathi ? "ऑर्डर करा" : isHindi ? "ऑर्डर करें" : "Order"}</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom Order Box / Direct Hotline */}
        <div className="mt-10 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-[#071A24] to-[#0D2634] text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-white/10">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl sm:text-2xl font-bold font-marathi-display text-white">
              {isMarathi
                ? "आपल्या आवडीचा मासा या यादीत दिसत नाही का?"
                : isHindi
                ? "क्या आपकी पसंद की मछली इस सूची में नहीं है?"
                : "Looking for a Specific Rare Catch?"}
            </h3>
            <p className="text-xs sm:text-sm text-white/75 font-marathi-body max-w-xl">
              {isMarathi
                ? "आम्ही दररोज पहाटे थेट बंदरावर असतो. आपल्याला हवी असलेली कोणतीही खास मासोळी किंवा मोठ्या प्रमाणातील ऑर्डरसाठी त्वरित संपर्क करा."
                : isHindi
                ? "हम प्रतिदिन सुबह सीधे बंदरगाह पर उपस्थित रहते हैं। अपनी पसंद की किसी भी खास मछली या बड़े ऑर्डर के लिए तुरंत संपर्क करें।"
                : "Our sourcing team is at the coast daily. Call or WhatsApp us directly for custom bulk orders or special harbour requests."}
            </p>
          </div>

          <a
            href="#order"
            className="shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0A9AD9] hover:bg-[#6EC6F0] text-[#071A24] font-extrabold text-xs uppercase tracking-wider transition-all duration-200 shadow-md"
          >
            <span>{isMarathi ? "थेट ऑर्डर नोंदणी करा" : isHindi ? "सीधे ऑर्डर दर्ज करें" : "Custom Order Now"}</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  );
}
