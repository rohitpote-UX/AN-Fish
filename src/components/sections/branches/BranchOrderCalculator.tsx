"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, ShoppingBag, Sparkles, Check, Phone } from "lucide-react";
import { Branch } from "@/types";

export interface LiveFishOption {
  id: string;
  nameMr: string;
  nameEn: string;
  rate: string;
  /** ₹ per kg as a number (live prices only) */
  price?: number;
}

interface BranchOrderCalculatorProps {
  branch: Branch;
  locale: string;
  /** Today's available fish with the branch's own price (from the admin panel). Falls back to the static list. */
  liveFish?: LiveFishOption[];
  /** The branch's own WhatsApp number (digits only, with country code). */
  whatsapp?: string;
  /** When set, the order is also saved to the database so the branch admin sees it in their list. */
  saveToBranchSlug?: string;
}

const FISH_OPTIONS = [
  { id: "paplet", nameMr: "सिल्व्हर पापलेट (A-Grade)", nameEn: "Silver Pomfret", rate: "₹1,150/kg" },
  { id: "surmai", nameMr: "किंग सुरमई स्टेक्स", nameEn: "King Surmai Steaks", rate: "₹980/kg" },
  { id: "prawns", nameMr: "रॉयल टायगर कोळंबी", nameEn: "Royal Tiger Prawns", rate: "₹750/kg" },
  { id: "rawas", nameMr: "इंडियन सामन (रावस)", nameEn: "Indian Salmon (Rawas)", rate: "₹880/kg" },
  { id: "bangda", nameMr: "ताजा सागरी बांगडा", nameEn: "Fresh Bangda", rate: "₹280/kg" },
  { id: "rohu", nameMr: "कृष्णा काठ गोड रोहू", nameEn: "River Fresh Rohu", rate: "₹220/kg" },
  { id: "bombil", nameMr: "अस्सल बोंबील", nameEn: "Fresh Bombil", rate: "₹240/kg" },
  { id: "chimbori", nameMr: "गावठी कांदळवन चिंबोरी", nameEn: "Mud Crabs (Chimbori)", rate: "₹650/kg" },
];

const WEIGHT_OPTIONS = ["0.5 kg", "1 kg", "1.5 kg", "2 kg", "3 kg", "5 kg (होलसेल)"];

const CUT_OPTIONS = [
  { id: "tawa", nameMr: "तवा फ्राय कट (पातळ स्लाईस)", nameEn: "Tawa Fry Cut" },
  { id: "curry", nameMr: "कालवण कट (रस्स्यासाठी मध्यम)", nameEn: "Curry Cut" },
  { id: "whole", nameMr: "अख्खा स्वच्छ (खवले व घाण साफ)", nameEn: "Whole Cleaned" },
  { id: "boneless", nameMr: "बोनलेस फिलेट (काटे नसलेले)", nameEn: "Boneless Fillet" },
];

const SPICE_OPTIONS = [
  { id: "none", nameMr: "मसाला नको", nameEn: "No Masala", extra: "₹0" },
  { id: "fry", nameMr: "+ AN फिश स्पेशल फ्राय मसाला", nameEn: "+ AN Fish Fry Masala", extra: "₹80" },
  { id: "curry", nameMr: "+ AN मालवणी कालवण मसाला", nameEn: "+ AN Malvani Curry Masala", extra: "₹90" },
];

export function BranchOrderCalculator({ branch, locale, liveFish, whatsapp, saveToBranchSlug }: BranchOrderCalculatorProps) {
  const fishOptions = liveFish ?? FISH_OPTIONS;
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";

  const router = useRouter();
  const [selectedFish, setSelectedFish] = useState<LiveFishOption>(fishOptions[0]);
  const [selectedWeight, setSelectedWeight] = useState(WEIGHT_OPTIONS[1]);
  const [selectedCut, setSelectedCut] = useState(CUT_OPTIONS[0]);
  const [selectedSpice, setSelectedSpice] = useState(SPICE_OPTIONS[0]);

  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");

  const buildWhatsappLink = (orderId?: number) => {
    const lang = isMarathi ? "mr" : isHindi ? "hi" : "en";
    const L = {
      mr: { head: "नवीन ऑर्डर", branch: "शाखा", detail: "ऑर्डर तपशील", cut: "कटिंग", masala: "मसाला", total: "अंदाजे रक्कम", pickup: "दालनात येऊन घेणे · पैसे दालनात द्यायचे", name: "नाव", mobile: "मोबाईल", ask: "कृपया उपलब्धता कन्फर्म करा. धन्यवाद! 🙏", rate: "भाव" },
      hi: { head: "नया ऑर्डर", branch: "शाखा", detail: "ऑर्डर विवरण", cut: "कटिंग", masala: "मसाला", total: "अनुमानित राशि", pickup: "शाखा से खुद लेना · भुगतान शाखा में", name: "नाम", mobile: "मोबाइल", ask: "कृपया उपलब्धता कन्फर्म करें। धन्यवाद! 🙏", rate: "भाव" },
      en: { head: "New Order", branch: "Branch", detail: "Order details", cut: "Cut", masala: "Masala", total: "Estimated total", pickup: "Store pickup · pay at the store", name: "Name", mobile: "Mobile", ask: "Please confirm availability. Thank you! 🙏", rate: "Rate" },
    }[lang];
    const fishName = lang === "en" ? selectedFish.nameEn : selectedFish.nameMr;
    const cutName = lang === "en" ? selectedCut.nameEn : selectedCut.nameMr;
    const spiceName = lang === "en" ? selectedSpice.nameEn : selectedSpice.nameMr;
    const kg = parseFloat(selectedWeight) || 0;
    const rate = selectedFish.price ?? (parseFloat(selectedFish.rate.replace(/[^0-9.]/g, "")) || 0);
    const total = rate && kg ? Math.round(rate * kg) : 0;
    const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
    const bar = "━━━━━━━━━━━━━━";
    const lines = [
      "🐟 *AN FISH WORLD*",
      bar,
      `🧾 *${L.head}${orderId ? `  #${orderId}` : ""}*`,
      `📍 ${L.branch}: ${lang === "en" ? branch.nameEn : branch.nameMr}`,
      "",
      `*${L.detail}*`,
      `1️⃣ *${fishName}*`,
      `    ⚖️ ${selectedWeight}${rate ? `  ×  ${inr(rate)}/kg` : ""}`,
      `    🔪 ${L.cut}: ${cutName}`,
      ...(selectedSpice.id !== "none" ? [`    🌶️ ${L.masala}: ${spiceName}`] : []),
      bar,
      ...(total ? [`💰 *${L.total}: ${inr(total)}*`] : []),
      `🏪 ${L.pickup}`,
      ...(orderId && custName.trim() ? [bar, `👤 ${L.name}: ${custName.trim()}`, `📞 ${L.mobile}: ${custPhone.replace(/\D/g, "")}`] : []),
      "",
      L.ask,
    ];
    const cleanPhone = (whatsapp ?? branch.phone).replace(/[^0-9]/g, "");
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
  };

  const submitOrder = async () => {
    const phone = custPhone.replace(/\D/g, "");
    if (custName.trim().length < 2 || phone.length !== 10) {
      setFormError(isMarathi ? "कृपया नाव आणि १० अंकी मोबाईल नंबर टाका" : isHindi ? "कृपया नाम और १० अंकों का मोबाइल नंबर डालें" : "Please enter your name and a 10-digit mobile number");
      return;
    }
    setFormError("");
    setSending(true);
    // Open the tab right away (browsers block pop-ups opened after an await), fill the link in afterwards.
    const tab = window.open("", "_blank");
    let orderId: number | undefined;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchSlug: saveToBranchSlug,
          fishSlug: selectedFish.id,
          price: selectedFish.price,
          weightKg: parseFloat(selectedWeight),
          cut: selectedCut.nameMr,
          masala: selectedSpice.id === "none" ? "none" : selectedSpice.nameMr,
          name: custName.trim(),
          phone,
        }),
      });
      if (res.ok) orderId = (await res.json()).id;
      else if (res.status === 409) {
        tab?.close();
        const e: { error?: string; left?: number; price?: number } = await res.json().catch(() => ({}));
        if (e.error === "price" && e.price) {
          const rate = `₹${e.price.toLocaleString("en-IN")}/kg`;
          setSelectedFish({ ...selectedFish, price: e.price, rate });
          setFormError(isMarathi ? `भाव बदलला आहे: आता ${rate}. मान्य असल्यास पुन्हा ऑर्डर पाठवा.` : isHindi ? `भाव बदल गया है: अब ${rate}। मंज़ूर हो तो ऑर्डर फिर से भेजें।` : `The price has changed: it is now ${rate}. If that is fine, send the order again.`);
          router.refresh();
        } else if (e.error === "stock") setFormError(isMarathi ? `आता फक्त ${e.left} kg शिल्लक आहे. कमी वजन निवडा.` : isHindi ? `अभी सिर्फ ${e.left} kg बचा है। कम वज़न चुनें।` : `Only ${e.left} kg is left right now. Please choose a smaller weight.`);
        else setFormError(isMarathi ? "ही मासोळी आता उपलब्ध नाही. पेज रिफ्रेश करा." : isHindi ? "यह मछली अभी उपलब्ध नहीं है। पेज रिफ्रेश करें।" : "This fish is no longer available. Please refresh.");
        setSending(false);
        return;
      }
    } catch {
      /* saving failed: still let the customer order on WhatsApp */
    }
    const link = buildWhatsappLink(orderId);
    if (tab) tab.location.href = link;
    else window.location.href = link;
    setSending(false);
  };

  const inputCls = "h-11 w-full rounded-xl border border-white/15 bg-[#04151F] px-3 text-sm font-semibold text-white outline-none placeholder:text-white/35 focus:border-[#38BDF8]";

  return (
    <div className="rounded-3xl bg-gradient-to-b from-[#0B2535] via-[#091F2C] to-[#061824] border border-white/10 p-6 sm:p-8 shadow-2xl">
      <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-white/10">
        <div>
          <span className="text-xs font-bold text-[#FBBF24] uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {isMarathi ? "त्वरित ऑर्डर कॅल्क्युलेटर" : isHindi ? "त्वरित ऑर्डर कैलकुलेटर" : "Instant Order Builder"}
          </span>
          <h3 className="text-xl sm:text-2xl font-black font-marathi-display text-white mt-1">
            {isMarathi ? "मासोळी निवडा व थेट व्हॉट्सॲपवर मागवा" : isHindi ? "मछली चुनें व सीधे व्हाट्सएप पर मंगवाएं" : "Select Catch & Order via WhatsApp"}
          </h3>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
          ● {isMarathi ? "थेट दालन संपर्क" : isHindi ? "सीधा शाखा संपर्क" : "Direct Branch"}
        </span>
      </div>

      <div className="space-y-5">
        {/* 1. Fish Choice */}
        <div>
          <label className="block text-xs font-bold font-marathi-display text-white/90 mb-2">
            {isMarathi ? "१. मासोळीचा प्रकार निवडा (Select Fish):" : isHindi ? "१. मछली का प्रकार चुनें (Select Fish):" : "1. Select Fish Catch:"}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {fishOptions.map((f) => {
              const active = selectedFish.id === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFish(f)}
                  className={`min-h-0 p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                    active
                      ? "bg-[#0A9AD9]/25 border-[#38BDF8] text-white shadow-md ring-1 ring-[#38BDF8]"
                      : "bg-[#04151F] border-white/10 text-white/70 hover:border-white/30"
                  }`}
                >
                  <span className="block text-xs font-bold font-marathi-display truncate text-white">
                    {isMarathi || isHindi ? f.nameMr : f.nameEn}
                  </span>
                  <span className="block text-[0.68rem] font-black text-[#FBBF24] mt-0.5">
                    {f.rate}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Weight */}
        <div>
          <label className="block text-xs font-bold font-marathi-display text-white/90 mb-2">
            {isMarathi ? "२. हवे असलेले वजन निवडा (Weight):" : isHindi ? "२. मनचाहा वज़न चुनें (Weight):" : "2. Select Weight:"}
          </label>
          <div className="flex flex-wrap gap-2">
            {WEIGHT_OPTIONS.map((w) => {
              const active = selectedWeight === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => setSelectedWeight(w)}
                  className={`min-h-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    active
                      ? "bg-[#FBBF24] text-[#071A24] border-[#FBBF24] shadow-md font-black"
                      : "bg-[#04151F] border-white/10 text-white/80 hover:border-white/30"
                  }`}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Free Cutting Option */}
        <div>
          <label className="block text-xs font-bold font-marathi-display text-white/90 mb-2">
            {isMarathi ? "३. मोफत चोख कटिंग प्रकार (Free Cutting Style):" : isHindi ? "३. मुफ्त कटिंग शैली (Free Cutting Style):" : "3. Free Cutting Style:"}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CUT_OPTIONS.map((c) => {
              const active = selectedCut.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCut(c)}
                  className={`min-h-0 p-2.5 rounded-xl text-left border flex items-center justify-between transition-all cursor-pointer ${
                    active
                      ? "bg-[#0284C7]/25 border-[#38BDF8] text-white shadow-md"
                      : "bg-[#04151F] border-white/10 text-white/70 hover:border-white/30"
                  }`}
                >
                  <span className="text-xs font-bold font-marathi-display text-white">
                    {isMarathi || isHindi ? c.nameMr : c.nameEn}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-2" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Masala Add-on */}
        <div>
          <label className="block text-xs font-bold font-marathi-display text-white/90 mb-2">
            {isMarathi ? "४. सोबत ए एन स्पेशल मसाला हवा आहे का? (Spice Add-on):" : isHindi ? "४. साथ में ए एन स्पेशल मसाला चाहिए? (Spice Add-on):" : "4. Special Masala Add-on:"}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SPICE_OPTIONS.map((s) => {
              const active = selectedSpice.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSpice(s)}
                  className={`min-h-0 p-2.5 rounded-xl text-left border flex items-center justify-between transition-all cursor-pointer ${
                    active
                      ? "bg-amber-500/20 border-[#FBBF24] text-white shadow-md"
                      : "bg-[#04151F] border-white/10 text-white/70 hover:border-white/30"
                  }`}
                >
                  <span className="text-xs font-semibold font-marathi-display text-white truncate">
                    {isMarathi || isHindi ? s.nameMr : s.nameEn}
                  </span>
                  <span className="text-[0.68rem] text-[#FBBF24] font-bold shrink-0 ml-1">
                    {s.extra}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Pickup info (orders are collected from the store; no delivery) */}
        <div className="pt-2">
          <div className="rounded-xl border border-[#38BDF8]/40 bg-[#0A9AD9]/15 p-3 text-center font-marathi-display">
            <span className="block text-xs font-bold text-white">{isMarathi ? "🏪 दालनातून स्वतः पिकअप" : isHindi ? "🏪 शाखा से खुद पिकअप" : "🏪 In-Store Pickup"}</span>
            <span className="mt-0.5 block text-[0.65rem] font-semibold text-[#38BDF8]">
              {isMarathi ? "ऑर्डर तयार करून ठेवले जाईल · पैसे दालनात द्या" : isHindi ? "ऑर्डर तैयार रखा जाएगा · भुगतान शाखा में करें" : "Order kept ready · pay at the store"}
            </span>
          </div>
        </div>

        {/* SUBMIT BUTTON */}
        <div className="pt-3">
          {saveToBranchSlug ? (
            <>
              <div className="mb-3 grid gap-3 sm:grid-cols-2">
                <input value={custName} onChange={(e) => setCustName(e.target.value)} autoComplete="name" maxLength={120} className={inputCls} placeholder={isMarathi ? "तुमचे नाव" : isHindi ? "आपका नाम" : "Your name"} aria-label="Name" />
                <input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} inputMode="numeric" autoComplete="tel-national" maxLength={14} className={inputCls} placeholder={isMarathi ? "मोबाईल नंबर (१० अंक)" : isHindi ? "मोबाइल नंबर (१० अंक)" : "Mobile number (10 digits)"} aria-label="Mobile number" />
              </div>
              {formError && <p role="alert" className="mb-3 rounded-lg bg-red-500/15 px-3 py-2 text-xs font-bold text-red-300">{formError}</p>}
              <button type="button" onClick={submitOrder} disabled={sending} className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-gradient-to-r from-[#0A9AD9] via-[#0284C7] to-[#25D366] hover:from-[#38BDF8] hover:to-[#25D366] text-white font-black text-sm uppercase tracking-wider transition-all duration-300 shadow-[0_8px_30px_rgba(37,211,102,0.4)] hover:shadow-[0_12px_40px_rgba(37,211,102,0.6)] cursor-pointer font-marathi-display disabled:opacity-70">
            <MessageCircle className="w-5 h-5 fill-current shrink-0" />
            <span>
              {isMarathi
                ? `व्हॉट्सॲपवर ही ऑर्डर पाठवा (${selectedFish.nameMr.split(" ")[0]} - ${selectedWeight})`
                : isHindi
                ? `व्हाट्सएप पर यह ऑर्डर भेजें (${selectedFish.nameMr.split(" ")[0]} - ${selectedWeight})`
                : `Send Order via WhatsApp (${selectedFish.nameEn} - ${selectedWeight})`}
            </span>
              </button>
            </>
          ) : (
            <a href={buildWhatsappLink()} target="_blank" rel="noopener noreferrer" className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-gradient-to-r from-[#0A9AD9] via-[#0284C7] to-[#25D366] hover:from-[#38BDF8] hover:to-[#25D366] text-white font-black text-sm uppercase tracking-wider transition-all duration-300 shadow-[0_8px_30px_rgba(37,211,102,0.4)] hover:shadow-[0_12px_40px_rgba(37,211,102,0.6)] cursor-pointer font-marathi-display">
            <MessageCircle className="w-5 h-5 fill-current shrink-0" />
            <span>
              {isMarathi
                ? `व्हॉट्सॲपवर ही ऑर्डर पाठवा (${selectedFish.nameMr.split(" ")[0]} - ${selectedWeight})`
                : isHindi
                ? `व्हाट्सएप पर यह ऑर्डर भेजें (${selectedFish.nameMr.split(" ")[0]} - ${selectedWeight})`
                : `Send Order via WhatsApp (${selectedFish.nameEn} - ${selectedWeight})`}
            </span>
            </a>
          )}

          <p className="text-center text-[0.68rem] text-white/60 font-marathi-body mt-2">
            💡 {isMarathi ? `एका क्लिकवर थेट ${branch.villageNameMr || branch.nameMr} दालनाच्या व्यवस्थापकाशी चॅट सुरू होईल.` : isHindi ? `एक क्लिक पर सीधे ${branch.villageNameMr || branch.nameMr} शाखा के प्रबंधक से चैट शुरू होगी।` : `One click starts direct chat with the manager of ${branch.nameEn}.`}
          </p>
        </div>
      </div>
    </div>
  );
}
