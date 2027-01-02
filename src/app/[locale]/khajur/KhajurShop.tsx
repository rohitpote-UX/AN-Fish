"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Banknote, CheckCircle2, Copy, Loader2, MapPin, MessageCircle, Minus, Plus, Search, ShoppingBag, Truck, X } from "lucide-react";
import { DateFruitIcon } from "@/components/ui/DateFruitIcon";
import type { KhajurProduct, KhajurSettings } from "@/lib/khajur";
import { Link } from "@/i18n/routing";
import { PINCODE, upiUrl } from "@/lib/khajurShared";

const Qr = dynamic(() => import("qrcode.react").then((m) => m.QRCodeSVG), { ssr: false });
/** The customer's own phone remembers the address for the next order; it is not sent anywhere by this. */
const MEM = "anfish_khajur_address";
const MEM_KEYS = ["pincode", "name", "phone", "address", "city", "area"] as const;

type L = "mr" | "en" | "hi";
const TX = {
  badge: { mr: "घरपोच डिलिव्हरी", en: "Home delivery", hi: "होम डिलीवरी" },
  title: { mr: "प्रीमियम खजूर", en: "Premium Dates", hi: "प्रीमियम खजूर" },
  sub: { mr: "अजवा, मेडजूल, सफावी… सर्व प्रकारचे खजूर — ऑनलाइन ऑर्डर करा, आम्ही घरी पोहोचवतो.", en: "Ajwa, Medjool, Safawi and more — order online, we deliver to your home.", hi: "अजवा, मेडजूल, सफावी… सभी तरह के खजूर — ऑनलाइन ऑर्डर करें, हम घर पहुँचाते हैं।" },
  freeAbove: { mr: "पेक्षा जास्त ऑर्डरवर मोफत डिलिव्हरी", en: "free delivery above", hi: "से ऊपर मुफ़्त डिलीवरी" },
  delivery: { mr: "डिलिव्हरी", en: "Delivery", hi: "डिलीवरी" },
  free: { mr: "मोफत", en: "Free", hi: "मुफ़्त" },
  add: { mr: "बास्केटमध्ये टाका", en: "Add to basket", hi: "बास्केट में डालें" },
  out: { mr: "संपले", en: "Sold out", hi: "खत्म" },
  only: { mr: "फक्त", en: "Only", hi: "सिर्फ़" },
  left: { mr: "शिल्लक", en: "left", hi: "बचे" },
  basket: { mr: "तुमची बास्केट", en: "Your basket", hi: "आपकी बास्केट" },
  empty: { mr: "खजूर निवडा — इथे दिसतील.", en: "Pick your dates — they appear here.", hi: "खजूर चुनें — यहाँ दिखेंगे।" },
  subtotal: { mr: "एकूण", en: "Subtotal", hi: "कुल" },
  total: { mr: "देय रक्कम", en: "Total", hi: "कुल राशि" },
  order: { mr: "ऑर्डर करा", en: "Place order", hi: "ऑर्डर करें" },
  checkout: { mr: "डिलिव्हरीचा पत्ता", en: "Delivery details", hi: "डिलीवरी का पता" },
  name: { mr: "तुमचे नाव", en: "Your name", hi: "आपका नाम" },
  phone: { mr: "मोबाईल नंबर (10 अंकी)", en: "Mobile number (10 digits)", hi: "मोबाइल नंबर (10 अंक)" },
  address: { mr: "पूर्ण पत्ता (घर क्र., गल्ली, गाव)", en: "Full address (house, street, town)", hi: "पूरा पता (मकान, गली, शहर)" },
  area: { mr: "जवळची खूण / परिसर", en: "Landmark / area", hi: "नज़दीकी निशानी / इलाका" },
  note: { mr: "टीप (ऐच्छिक)", en: "Note (optional)", hi: "नोट (वैकल्पिक)" },
  pay: { mr: "आधी ऑनलाइन पेमेंट, मग डिलिव्हरी. कॅश ऑन डिलिव्हरी नाही.", en: "Pay online first, then we deliver. No cash on delivery.", hi: "पहले ऑनलाइन भुगतान, फिर डिलीवरी। कैश ऑन डिलीवरी नहीं है।" },
  confirm: { mr: "पेमेंटकडे जा", en: "Continue to payment", hi: "भुगतान पर जाएँ" },
  pin: { mr: "पिनकोड", en: "Pincode", hi: "पिनकोड" },
  pinAsk: { mr: "डिलिव्हरी कुठे हवी? आधी पिनकोड टाका", en: "Where should we deliver? Enter your pincode first", hi: "डिलीवरी कहाँ चाहिए? पहले पिनकोड डालें" },
  pinYes: { mr: "या पिनकोडवर घरपोच डिलिव्हरी मिळते", en: "We deliver to this pincode", hi: "इस पिनकोड पर होम डिलीवरी मिलती है" },
  pinNo: { mr: "सध्या या पिनकोडवर डिलिव्हरी मिळत नाही. दुसरा पिनकोड टाकून पाहा.", en: "We do not deliver to this pincode yet. Try another one.", hi: "अभी इस पिनकोड पर डिलीवरी नहीं है। दूसरा पिनकोड डालें।" },
  city: { mr: "गाव / शहर", en: "Town / city", hi: "गाँव / शहर" },
  badName: { mr: "तुमचे नाव लिहा.", en: "Enter your name.", hi: "अपना नाम लिखें।" },
  badPhone: { mr: "10 अंकी मोबाईल नंबर टाका.", en: "Enter a 10-digit mobile number.", hi: "10 अंकों का मोबाइल नंबर डालें।" },
  badAddress: { mr: "पूर्ण पत्ता लिहा: घर क्र., गल्ली (किमान 8 अक्षरे).", en: "Enter the full address: house, street (at least 8 characters).", hi: "पूरा पता लिखें: मकान, गली (कम से कम 8 अक्षर)।" },
  badCity: { mr: "गाव / शहर लिहा.", en: "Enter your town / city.", hi: "गाँव / शहर लिखें।" },
  track: { mr: "ऑर्डर ट्रॅक करा", en: "Track order", hi: "ऑर्डर ट्रैक करें" },
  moreInfo: { mr: "जवळची खूण किंवा टीप लिहायची आहे", en: "Add a landmark or note", hi: "नज़दीकी निशानी या नोट लिखें" },
  remembered: { mr: "मागच्या ऑर्डरची माहिती भरली आहे.", en: "Filled from your last order.", hi: "पिछले ऑर्डर की जानकारी भरी है।" },
  forget: { mr: "पुसा", en: "Clear", hi: "मिटाएँ" },
  payQr: { mr: "फोनमधल्या UPI ॲपने हा QR स्कॅन करा. रक्कम आपोआप येईल.", en: "Scan with any UPI app on your phone. The amount is filled in.", hi: "फ़ोन के UPI ऐप से यह QR स्कैन करें। राशि अपने आप आएगी।" },
  pinBad: { mr: "6 अंकी बरोबर पिनकोड टाका.", en: "Enter a valid 6-digit pincode.", hi: "6 अंकों का सही पिनकोड डालें।" },
  payNow: { mr: "आता पेमेंट करा", en: "Pay now", hi: "अभी भुगतान करें" },
  payDue: { mr: "भरायची रक्कम", en: "Amount to pay", hi: "भुगतान राशि" },
  payApp: { mr: "UPI ॲपने पैसे भरा", en: "Pay with a UPI app", hi: "UPI ऐप से भुगतान करें" },
  payHow: { mr: "GPay, PhonePe किंवा कोणत्याही UPI ॲपमधून या UPI ID वर पैसे पाठवा.", en: "Send the amount to this UPI ID from GPay, PhonePe or any UPI app.", hi: "GPay, PhonePe या किसी भी UPI ऐप से इस UPI ID पर पैसे भेजें।" },
  payAfter: { mr: "पैसे भरल्यावर स्क्रीनशॉट WhatsApp वर पाठवा. पैसे मिळाल्यावर ऑर्डर कन्फर्म होईल.", en: "After paying, send the screenshot on WhatsApp. We confirm the order once the money is received.", hi: "भुगतान के बाद स्क्रीनशॉट WhatsApp पर भेजें। पैसे मिलने पर ऑर्डर पक्का होगा।" },
  paidWa: { mr: "पैसे भरले — WhatsApp वर कळवा", en: "I have paid — tell us on WhatsApp", hi: "भुगतान हो गया — WhatsApp पर बताएँ" },
  copy: { mr: "कॉपी करा", en: "Copy", hi: "कॉपी करें" },
  copied: { mr: "कॉपी झाले", en: "Copied", hi: "कॉपी हो गया" },
  done: { mr: "ऑर्डर मिळाली!", en: "Order received!", hi: "ऑर्डर मिल गया!" },
  doneSub: { mr: "WhatsApp वर ऑर्डर पाठवा, आम्ही पेमेंटची माहिती देऊ. पैसे मिळाल्यावर ऑर्डर कन्फर्म होईल.", en: "Send the order on WhatsApp and we will share the payment details. We confirm it once the money is received.", hi: "WhatsApp पर ऑर्डर भेजें, हम भुगतान की जानकारी देंगे। पैसे मिलने पर ऑर्डर पक्का होगा।" },
  sendWa: { mr: "WhatsApp वर ऑर्डर पाठवा", en: "Send order on WhatsApp", hi: "WhatsApp पर ऑर्डर भेजें" },
  closed: { mr: "सध्या ऑनलाइन ऑर्डर बंद आहेत. कृपया नंतर प्रयत्न करा.", en: "Online orders are closed right now. Please try later.", hi: "अभी ऑनलाइन ऑर्डर बंद हैं। कृपया बाद में कोशिश करें।" },
  none: { mr: "लवकरच खजूर उपलब्ध होतील.", en: "Dates will be available soon.", hi: "जल्द ही खजूर उपलब्ध होंगे।" },
  err: { mr: "ऑर्डर पाठवता आली नाही. माहिती तपासा आणि पुन्हा प्रयत्न करा.", en: "Could not place the order. Check the details and try again.", hi: "ऑर्डर नहीं भेजा जा सका। जानकारी जाँचें और फिर कोशिश करें।" },
  step0: { mr: "पिनकोड टाका", en: "Enter pincode", hi: "पिनकोड डालें" },
  step1: { mr: "खजूर निवडा", en: "Pick dates", hi: "खजूर चुनें" },
  step2: { mr: "पत्ता भरा", en: "Add address", hi: "पता भरें" },
  step3: { mr: "पेमेंट करा", en: "Pay", hi: "भुगतान करें" },
  cod: { mr: "आधी पेमेंट, मग डिलिव्हरी", en: "Pay first, then delivery", hi: "पहले भुगतान, फिर डिलीवरी" },
  addShort: { mr: "टाका", en: "Add", hi: "डालें" },
  more: { mr: "अजून घ्या, मोफत डिलिव्हरी मिळवा:", en: "Add more for free delivery:", hi: "मुफ़्त डिलीवरी के लिए और जोड़ें:" },
  stockErr: { mr: "काही खजूर आत्ताच संपले. बास्केट तपासा.", en: "Some items just sold out. Please check your basket.", hi: "कुछ खजूर अभी खत्म हो गए। बास्केट जाँचें।" },
} as const;

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function Field({ label, error, children }: { label: string; error?: string | false; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-sm font-bold text-[#5B3A1E]/80">{label}</span>{children}{error && <span role="alert" className="mt-1 block text-sm font-bold text-red-700">{error}</span>}</label>;
}

export function KhajurShop({ locale, products, settings }: { locale: string; products: KhajurProduct[]; settings: KhajurSettings }) {
  const lang: L = locale === "en" ? "en" : locale === "hi" ? "hi" : "mr";
  const t = (k: keyof typeof TX) => TX[k][lang];
  const nm = (p: KhajurProduct) => (lang === "en" ? p.nameEn : p.nameMr);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [checkout, setCheckout] = useState(false);
  const [form, setForm] = useState({ pincode: "", name: "", phone: "", address: "", city: "", area: "", note: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ id: number; total: number; wa: string; upiId: string; upiName: string; track: string } | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [fromMemory, setFromMemory] = useState(false);
  const [copied, setCopied] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const [pin, setPin] = useState<{ code: string; ok: boolean | null }>({ code: "", ok: null });
  const pinFormat = PINCODE.test(form.pincode);
  const pinNo = pinFormat && pin.code === form.pincode && pin.ok === false;
  const pinOk = pinFormat && !pinNo;
  // ask the courier; no answer = carry on, the shop checks the order anyway
  const checkPin = async (code: string) => {
    const ok: boolean | null = await fetch(`/api/khajur-pincode?pin=${code}`).then((r) => r.json()).then((j) => j.ok ?? null, () => null);
    setPin({ code, ok });
  };

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const m = JSON.parse(localStorage.getItem(MEM) ?? "null") as Record<string, unknown> | null;
        if (!m || typeof m !== "object") return;
        const got = Object.fromEntries(MEM_KEYS.map((k) => [k, typeof m[k] === "string" ? (m[k] as string).slice(0, 380) : ""])) as Record<(typeof MEM_KEYS)[number], string>;
        if (!PINCODE.test(got.pincode)) return;
        // never over something already typed
        setForm((f) => (MEM_KEYS.some((k) => f[k]) ? f : { ...f, ...got }));
        setFromMemory(true); if (got.area) setMoreOpen(true);
        void checkPin(got.pincode);
      } catch { /* storage blocked or damaged: an empty form is fine */ }
    }, 0);
    return () => clearTimeout(id);
  }, []);
  const forget = () => {
    try { localStorage.removeItem(MEM); } catch { /* nothing stored */ }
    setForm({ pincode: "", name: "", phone: "", address: "", city: "", area: "", note: "", website: "" });
    setFromMemory(false); setMoreOpen(false);
  };

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const lines = Object.entries(cart).map(([id, qty]) => ({ p: byId.get(Number(id))!, qty })).filter((l) => l.p && l.qty > 0);
  const subtotal = lines.reduce((a, l) => a + l.p.price * l.qty, 0);
  const delivery = lines.length === 0 ? 0 : settings.freeAbove !== null && subtotal >= settings.freeAbove ? 0 : settings.deliveryCharge;
  const count = lines.reduce((a, l) => a + l.qty, 0);
  const toFree = settings.freeAbove !== null && settings.deliveryCharge > 0 ? Math.max(0, settings.freeAbove - subtotal) : 0;
  const setQty = (id: number, q: number) => setCart((c) => {
    const p = byId.get(id); const max = p?.stock ?? 50;
    const v = Math.max(0, Math.min(q, max, 50));
    const n = { ...c }; if (v) n[id] = v; else delete n[id]; return n;
  });

  const submit = async () => {
    setErr(""); setBusy(true);
    try {
      const res = await fetch("/api/khajur-orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: lines.map((l) => ({ id: l.p.id, qty: l.qty })), ...form, area: form.area || undefined, note: form.note || undefined, website: form.website || undefined }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(j.error === "stock" || j.error === "unavailable" ? t("stockErr") : j.error === "closed" ? t("closed") : j.error === "pincode" ? t("pinNo") : t("err")); return; }
      const msg = [
        `🛒 नवीन खजूर ऑर्डर #${j.id}`, "",
        `नाव: ${form.name}`, `मोबाईल: ${form.phone}`, `पिनकोड: ${form.pincode}`, `पत्ता: ${form.address}${form.area ? `, ${form.area}` : ""}, ${form.city}`, ...(form.note ? [`टीप: ${form.note}`] : []), "",
        ...j.lines.map((l: { name: string; unit: string; qty: number; amount: number }) => `• ${l.name} (${l.unit}) × ${l.qty} = ${inr(l.amount)}`),
        `डिलिव्हरी: ${j.delivery > 0 ? inr(j.delivery) : "मोफत"}`, `*एकूण: ${inr(j.total)}*`,
        "", j.upiId ? "पेमेंट केले आहे. स्क्रीनशॉट जोडत आहे." : "कृपया पेमेंटची माहिती पाठवा.",
      ].join("\n");
      const wa = `https://wa.me/${j.whatsapp}?text=${encodeURIComponent(msg)}`;
      setCopied(false);
      setDone({ id: j.id, total: j.total, wa, upiId: j.upiId ?? "", upiName: j.upiName ?? "", track: j.track ?? `/khajur/track?o=${j.id}` });
      try { localStorage.setItem(MEM, JSON.stringify(Object.fromEntries(MEM_KEYS.map((k) => [k, form[k]])))); setFromMemory(true); } catch { /* private mode: simply not remembered */ }
      setForm((f) => ({ ...f, note: "" }));
      setCart({}); setCheckout(false); setTried(false);
    } catch { setErr(t("err")); } finally { setBusy(false); }
  };

  const bad = {
    pincode: !pinOk, name: form.name.trim().length < 2, phone: !/^\d{10}$/.test(form.phone),
    address: form.address.trim().length < 8, city: form.city.trim().length < 2,
  };
  const [tried, setTried] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  // the button always answers: it either sends the order or shows what is missing and goes there
  const pressSubmit = () => {
    const first = (["pincode", "name", "phone", "address", "city"] as const).find((k) => bad[k]);
    if (!first) { void submit(); return; }
    setTried(true); setErr("");
    const el = formRef.current?.querySelector<HTMLElement>(`[data-f="${first}"]`);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const inp = "h-12 w-full rounded-xl border border-[#5B3A1E]/15 bg-white px-4 text-base outline-none focus:border-[#B7791F] focus:ring-4 focus:ring-[#B7791F]/15";

  const pinField = (
    <div>
      <label className="block"><span className="mb-1 block text-sm font-bold text-[#5B3A1E]/80">{t("pinAsk")}</span>
        <input value={form.pincode} onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setForm({ ...form, pincode: v }); if (PINCODE.test(v)) { void checkPin(v); setTimeout(() => nameRef.current?.focus(), 60); } }}
          inputMode="numeric" autoComplete="postal-code" data-f="pincode" aria-label={t("pin")} placeholder={t("pin")} className={inp + " h-14 text-xl font-extrabold tracking-[0.2em] placeholder:text-base placeholder:font-semibold placeholder:tracking-normal"} /></label>
      {(form.pincode.length === 6 || tried) && !pinOk && <p role="alert" className="mt-1 text-sm font-bold text-red-700">{pinNo ? t("pinNo") : t("pinBad")}</p>}
      {pinOk && pin.code === form.pincode && pin.ok && <p className="mt-1 flex items-center gap-1 text-sm font-bold text-emerald-700"><CheckCircle2 className="size-4" /> {t("pinYes")}</p>}
    </div>
  );

  const basket = (withButton: boolean) => (
    <div className="rounded-3xl bg-white p-5 shadow-xl shadow-[#5B3A1E]/10 ring-1 ring-[#5B3A1E]/10">
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#3B2414]"><ShoppingBag className="size-5 text-[#B7791F]" /> {t("basket")} {count > 0 && <span className="rounded-full bg-[#B7791F] px-2 text-sm text-white">{count}</span>}</h2>
      {lines.length === 0 ? <p className="py-8 text-center text-sm text-[#5B3A1E]/60">{t("empty")}</p> : (
        <ul className="mt-3 divide-y divide-[#5B3A1E]/10">
          {lines.map(({ p, qty }) => (
            <li key={p.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1"><p className="truncate font-bold text-[#3B2414]">{nm(p)}</p><p className="text-xs text-[#5B3A1E]/60">{p.unit} × {qty}</p></div>
              <p className="font-extrabold tabular-nums text-[#3B2414]">{inr(p.price * qty)}</p>
            </li>
          ))}
        </ul>
      )}
      {lines.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-[#5B3A1E]/10 pt-3 text-sm">
          <p className="flex justify-between text-[#5B3A1E]/70"><span>{t("subtotal")}</span><span className="tabular-nums">{inr(subtotal)}</span></p>
          <p className="flex justify-between text-[#5B3A1E]/70"><span>{t("delivery")}</span><span className="tabular-nums">{delivery > 0 ? inr(delivery) : <b className="text-emerald-700">{t("free")}</b>}</span></p>
          <p className="flex justify-between pt-1 text-lg font-extrabold text-[#3B2414]"><span>{t("total")}</span><span className="tabular-nums">{inr(subtotal + delivery)}</span></p>
          {withButton && <button onClick={() => setCheckout(true)} disabled={!settings.isOpen} className="mt-2 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#3B2414] text-lg font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-50"><Truck className="size-5" /> {t("order")}</button>}
        </div>
      )}
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
    <main className="min-h-screen bg-[#FBF6EE] pb-32 pt-32 text-[#3B2414] sm:pt-44">
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#4A2C15] via-[#3B2414] to-[#24150A] p-5 text-white shadow-xl shadow-[#3B2414]/20 sm:p-9">
          <span aria-hidden className="pointer-events-none absolute -right-6 -top-5 opacity-25 sm:right-6 sm:top-2"><DateFruitIcon className="size-36 sm:size-52" /></span>
          <span className="relative inline-flex items-center gap-2 rounded-full bg-[#E0A93B]/20 px-3 py-1 text-xs font-bold text-[#F4C768]"><Truck className="size-3.5" /> {t("badge")}</span>
          <h1 className="relative mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
          <p className="relative mt-2 max-w-xl text-sm leading-relaxed text-white/75 sm:text-lg">{t("sub")}</p>
          <div className="relative mt-4 flex flex-wrap gap-2 text-xs font-bold sm:text-sm">
            <Link href="/khajur/track" className="order-last inline-flex items-center gap-1.5 rounded-full bg-[#F4C768] px-4 py-1.5 text-[#24150A] hover:bg-white"><Search className="size-3.5" /> {t("track")}</Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><Truck className="size-3.5 text-[#F4C768]" /> {t("delivery")}: {settings.deliveryCharge > 0 ? inr(settings.deliveryCharge) : t("free")}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><Banknote className="size-3.5 text-[#F4C768]" /> {t("cod")}</span>
            {settings.freeAbove !== null && settings.deliveryCharge > 0 && <span className="rounded-full bg-emerald-400/20 px-3 py-1.5 text-emerald-200">{lang === "en" ? `${t("freeAbove")} ${inr(settings.freeAbove)}` : `${inr(settings.freeAbove)} ${t("freeAbove")}`}</span>}
            {settings.deliveryNote && <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><MapPin className="size-3.5 text-[#F4C768]" />{settings.deliveryNote}</span>}
          </div>
        </div>
        <ol className="mt-4 grid grid-cols-4 gap-2 text-center sm:max-w-2xl">
          {(["step0", "step1", "step2", "step3"] as const).map((k, i) => (
            <li key={k} className="rounded-2xl bg-white px-1 py-2.5 ring-1 ring-[#5B3A1E]/10">
              <span className="mx-auto grid size-6 place-items-center rounded-full bg-[#B7791F] text-xs font-extrabold text-white">{i + 1}</span>
              <span className="mt-1 block text-xs font-bold leading-tight">{t(k)}</span>
            </li>
          ))}
        </ol>
        {settings.isOpen && products.length > 0 && <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-[#5B3A1E]/10 sm:max-w-2xl">{pinField}</div>}
        {!settings.isOpen && <p className="mt-4 rounded-2xl bg-amber-100 px-5 py-4 font-bold text-amber-900">{t("closed")}</p>}
      </section>

      <section className="mx-auto mt-5 grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-[1fr_340px]">
        {products.length === 0 ? <p className="rounded-3xl bg-white p-12 text-center text-[#5B3A1E]/60 ring-1 ring-[#5B3A1E]/10">{t("none")}</p> : (
          <ul className="grid content-start gap-3 sm:grid-cols-3 sm:gap-4">
            {products.map((p) => {
              const q = cart[p.id] ?? 0; const out = p.stock !== null && p.stock <= 0;
              const off = p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
              const other = lang === "en" ? p.nameMr : p.nameEn;
              return (
                <li key={p.id} className={`flex gap-3 rounded-3xl bg-white p-3 shadow-sm ring-1 transition sm:flex-col sm:gap-0 sm:overflow-hidden sm:p-0 sm:hover:-translate-y-0.5 sm:hover:shadow-lg ${q ? "ring-2 ring-[#B7791F]" : "ring-[#5B3A1E]/10"} ${out ? "opacity-60" : ""}`}>
                  <div className="relative size-28 shrink-0 self-start overflow-hidden rounded-2xl bg-gradient-to-br from-[#F6EAD7] to-[#EBD5B3] sm:aspect-square sm:size-auto sm:self-auto sm:rounded-none">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.image ? <img src={p.image} alt={nm(p)} loading="lazy" className="size-full object-cover" /> : <span className="grid size-full place-items-center"><DateFruitIcon className="size-16 sm:size-24" /></span>}
                    {off > 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white sm:left-2.5 sm:top-2.5">-{off}%</span>}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col sm:p-3.5">
                    <p className="font-extrabold leading-snug">{nm(p)}</p>
                    <p className="text-xs text-[#5B3A1E]/60">{other.toLowerCase() !== nm(p).toLowerCase() ? `${other} · ` : ""}{p.unit}{p.origin ? ` · ${p.origin}` : ""}</p>
                    {p.description && <p className="mt-1 line-clamp-2 text-xs text-[#5B3A1E]/70">{p.description}</p>}
                    {p.stock !== null && p.stock > 0 && p.stock <= 10 && <p className="mt-1 text-xs font-bold text-amber-700">{t("only")} {p.stock} {t("left")}</p>}
                    <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2 sm:flex-col sm:items-stretch">
                      <p className="flex items-baseline gap-1.5"><span className="text-xl font-extrabold tabular-nums">{inr(p.price)}</span>{off > 0 && <span className="text-sm text-[#5B3A1E]/45 line-through">{inr(p.mrp!)}</span>}</p>
                      <div className="w-28 sm:w-full">
                        {out ? <p className="h-11 rounded-xl bg-[#5B3A1E]/8 text-center text-sm font-bold leading-[2.75rem] text-[#5B3A1E]/60">{t("out")}</p>
                          : q === 0 ? <button onClick={() => setQty(p.id, 1)} disabled={!settings.isOpen} className="flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-[#B7791F] text-sm font-extrabold text-white hover:bg-[#3B2414] active:scale-95 disabled:opacity-50"><Plus className="size-4" />{t("addShort")}</button>
                          : (
                            <div className="flex h-11 items-center justify-between rounded-xl bg-[#3B2414] px-1 text-white">
                              <button onClick={() => setQty(p.id, q - 1)} aria-label="-" className="grid size-9 place-items-center rounded-lg active:bg-white/20"><Minus className="size-4" /></button>
                              <span className="text-lg font-extrabold tabular-nums">{q}</span>
                              <button onClick={() => setQty(p.id, q + 1)} aria-label="+" className="grid size-9 place-items-center rounded-lg active:bg-white/20"><Plus className="size-4" /></button>
                            </div>
                          )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <aside className="hidden lg:block"><div className="sticky top-28">{basket(true)}</div></aside>
      </section>

      {/* phones: basket bar */}
      <AnimatePresence>
        {count > 0 && !checkout && (
          <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }} className="fixed inset-x-3 z-40 lg:hidden" style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
            {toFree > 0 && <p className="mx-3 rounded-t-2xl bg-emerald-600 px-3 py-1.5 text-center text-xs font-bold text-white">{t("more")} {inr(toFree)}</p>}
            <button onClick={() => setCheckout(true)} className="flex h-16 w-full items-center justify-between rounded-2xl bg-[#3B2414] px-4 text-white shadow-2xl active:scale-[0.98]">
              <span className="text-left leading-tight">
                <span className="block text-xl font-extrabold tabular-nums">{inr(subtotal + delivery)}</span>
                <span className="flex items-center gap-1 text-xs text-white/70"><ShoppingBag className="size-3.5" /> {count} · {t("basket")}</span>
              </span>
              <span className="rounded-xl bg-[#E0A93B] px-4 py-2.5 font-extrabold text-[#24150A]">{t("order")} →</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {checkout && createPortal(
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/55 sm:items-center sm:p-3" onClick={() => setCheckout(false)}>
          <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} role="dialog" aria-modal="true" aria-label={t("checkout")} ref={formRef} data-lenis-prevent className="max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[28px] bg-[#FBF6EE] px-5 pt-5 shadow-2xl sm:rounded-[28px] sm:px-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-extrabold">{t("checkout")}</h2><button onClick={() => setCheckout(false)} aria-label="Close" className="grid size-11 place-items-center rounded-full bg-white"><X className="size-5" /></button></div>
            {pinField}
            <div className="mt-4 lg:hidden">{basket(false)}</div>
            <div className="mt-4 space-y-3">
              {pinOk && <>
              {fromMemory && <p className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-1 text-sm font-semibold text-emerald-900"><span>{t("remembered")}</span><button type="button" onClick={forget} className="min-h-11 shrink-0 px-2 font-bold underline">{t("forget")}</button></p>}
              <Field label={t("name")} error={tried && bad.name && t("badName")}><input ref={nameRef} data-f="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inp} autoComplete="name" /></Field>
              <Field label={t("phone")} error={tried && bad.phone && t("badPhone")}><input data-f="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} type="tel" inputMode="numeric" className={inp} autoComplete="tel-national" /></Field>
              <Field label={t("address")} error={tried && bad.address && t("badAddress")}><textarea data-f="address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={3} maxLength={380} className={inp + " h-auto py-3"} autoComplete="street-address" /></Field>
              <Field label={t("city")} error={tried && bad.city && t("badCity")}><input data-f="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} maxLength={50} className={inp} autoComplete="address-level2" /></Field>
              {!moreOpen ? <button type="button" onClick={() => setMoreOpen(true)} className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#8A5A12] underline"><Plus className="size-4" /> {t("moreInfo")}</button> : <>
              <Field label={t("area")}><input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className={inp} /></Field>
              <Field label={t("note")}><input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={inp} /></Field>
              </>}
              <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
              </>}
              <p className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#5B3A1E]/80 ring-1 ring-[#5B3A1E]/10"><Banknote className="mr-1.5 inline size-4 text-[#B7791F]" />{t("pay")}</p>
              <div className="sticky bottom-0 -mx-5 space-y-2 border-t border-[#5B3A1E]/10 bg-[#FBF6EE] px-5 pt-3 sm:-mx-6 sm:px-6" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
                {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{err}</p>}
                <button onClick={pressSubmit} disabled={busy || lines.length === 0} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#3B2414] text-lg font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-50">
                  {busy && <Loader2 className="size-5 animate-spin" />} {t("confirm")} · {inr(subtotal + delivery)}
                </button>
              </div>
            </div>
          </motion.div>
        </div>,
        document.body,
      )}

      {/* does not close on an outside tap: the payment details must not disappear by accident */}
      {done && createPortal(
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/50 p-3">
          <div role="dialog" aria-modal="true" aria-label={t("done")} data-lenis-prevent className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-[28px] bg-white p-6 text-center shadow-2xl">
            <button onClick={() => setDone(null)} aria-label="Close" className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-[#FBF6EE]"><X className="size-5" /></button>
            <CheckCircle2 className="mx-auto size-14 text-emerald-600" />
            <h2 className="mt-2 text-2xl font-extrabold">{t("done")} <span className="text-[#5B3A1E]/60">#{done.id}</span></h2>
            <div className="mt-4 rounded-2xl bg-[#FBF6EE] p-4">
              <p className="text-sm font-bold text-[#5B3A1E]/70">{done.upiId ? t("payNow") : t("payDue")}</p>
              <p className="text-4xl font-extrabold tabular-nums">{inr(done.total)}</p>
              {done.upiId && (
                <>
                  <div className="mt-3 hidden flex-col items-center lg:flex">
                    <span className="rounded-2xl bg-white p-3 ring-1 ring-[#5B3A1E]/15"><Qr value={upiUrl({ upiId: done.upiId, upiName: done.upiName, amount: done.total, id: done.id })} size={168} level="M" title={done.upiId} /></span>
                    <p className="mt-2 text-sm font-semibold">{t("payQr")}</p>
                  </div>
                  <p className="mt-2 text-sm text-[#5B3A1E]/70">{t("payHow")}</p>
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-white p-2 pl-4 ring-1 ring-[#5B3A1E]/15">
                    <span className="min-w-0 flex-1 text-left leading-tight"><b className="block break-all">{done.upiId}</b>{done.upiName && <span className="text-xs text-[#5B3A1E]/60">{done.upiName}</span>}</span>
                    <button onClick={() => navigator.clipboard?.writeText(done.upiId).then(() => setCopied(true), () => undefined)} className="flex h-11 shrink-0 items-center gap-1.5 rounded-lg bg-[#5B3A1E]/8 px-3 text-sm font-bold"><Copy className="size-4" /> {copied ? t("copied") : t("copy")}</button>
                  </div>
                  <a href={upiUrl({ upiId: done.upiId, upiName: done.upiName, amount: done.total, id: done.id })} className="mt-3 flex h-14 items-center justify-center gap-2 rounded-2xl bg-[#3B2414] text-lg font-extrabold text-white lg:hidden"><Banknote className="size-5" /> {t("payApp")}</a>
                </>
              )}
            </div>
            <p className="mt-3 text-sm text-[#5B3A1E]/80">{done.upiId ? t("payAfter") : t("doneSub")}</p>
            <a href={done.wa} target="_blank" rel="noreferrer" className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-3 py-2 text-base font-extrabold text-white"><MessageCircle className="size-5 shrink-0" /> {done.upiId ? t("paidWa") : t("sendWa")}</a>
            <Link href={done.track} className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-bold text-[#8A5A12] underline"><Search className="size-4" /> {t("track")}</Link>
          </div>
        </div>,
        document.body,
      )}
    </main>
    </MotionConfig>
  );
}
