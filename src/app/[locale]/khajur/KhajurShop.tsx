"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Loader2, MapPin, MessageCircle, Minus, Plus, ShoppingBag, Truck, X } from "lucide-react";
import type { KhajurProduct, KhajurSettings } from "@/lib/khajur";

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
  pay: { mr: "पेमेंट: डिलिव्हरीच्या वेळी रोख / UPI", en: "Payment: cash / UPI on delivery", hi: "भुगतान: डिलीवरी पर नकद / UPI" },
  confirm: { mr: "ऑर्डर निश्चित करा", en: "Confirm order", hi: "ऑर्डर पक्का करें" },
  done: { mr: "ऑर्डर मिळाली!", en: "Order received!", hi: "ऑर्डर मिल गया!" },
  doneSub: { mr: "आम्ही लवकरच फोन / WhatsApp करून कन्फर्म करू.", en: "We will confirm shortly by phone / WhatsApp.", hi: "हम जल्द ही फ़ोन / WhatsApp पर पुष्टि करेंगे।" },
  sendWa: { mr: "WhatsApp वर ऑर्डर पाठवा", en: "Send order on WhatsApp", hi: "WhatsApp पर ऑर्डर भेजें" },
  closed: { mr: "सध्या ऑनलाइन ऑर्डर बंद आहेत. कृपया नंतर प्रयत्न करा.", en: "Online orders are closed right now. Please try later.", hi: "अभी ऑनलाइन ऑर्डर बंद हैं। कृपया बाद में कोशिश करें।" },
  none: { mr: "लवकरच खजूर उपलब्ध होतील.", en: "Dates will be available soon.", hi: "जल्द ही खजूर उपलब्ध होंगे।" },
  err: { mr: "ऑर्डर पाठवता आली नाही. माहिती तपासा आणि पुन्हा प्रयत्न करा.", en: "Could not place the order. Check the details and try again.", hi: "ऑर्डर नहीं भेजा जा सका। जानकारी जाँचें और फिर कोशिश करें।" },
  stockErr: { mr: "काही खजूर आत्ताच संपले. बास्केट तपासा.", en: "Some items just sold out. Please check your basket.", hi: "कुछ खजूर अभी खत्म हो गए। बास्केट जाँचें।" },
} as const;

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function KhajurShop({ locale, products, settings }: { locale: string; products: KhajurProduct[]; settings: KhajurSettings }) {
  const lang: L = locale === "en" ? "en" : locale === "hi" ? "hi" : "mr";
  const t = (k: keyof typeof TX) => TX[k][lang];
  const nm = (p: KhajurProduct) => (lang === "en" ? p.nameEn : p.nameMr);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [checkout, setCheckout] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", address: "", area: "", note: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ id: number; total: number; wa: string } | null>(null);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const lines = Object.entries(cart).map(([id, qty]) => ({ p: byId.get(Number(id))!, qty })).filter((l) => l.p && l.qty > 0);
  const subtotal = lines.reduce((a, l) => a + l.p.price * l.qty, 0);
  const delivery = lines.length === 0 ? 0 : settings.freeAbove !== null && subtotal >= settings.freeAbove ? 0 : settings.deliveryCharge;
  const count = lines.reduce((a, l) => a + l.qty, 0);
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
      if (!res.ok) { setErr(j.error === "stock" || j.error === "unavailable" ? t("stockErr") : j.error === "closed" ? t("closed") : t("err")); return; }
      const msg = [
        `🛒 नवीन खजूर ऑर्डर #${j.id}`, "",
        `नाव: ${form.name}`, `मोबाईल: ${form.phone}`, `पत्ता: ${form.address}${form.area ? `, ${form.area}` : ""}`, ...(form.note ? [`टीप: ${form.note}`] : []), "",
        ...j.lines.map((l: { name: string; unit: string; qty: number; amount: number }) => `• ${l.name} (${l.unit}) × ${l.qty} = ${inr(l.amount)}`),
        `डिलिव्हरी: ${j.delivery > 0 ? inr(j.delivery) : "मोफत"}`, `*एकूण: ${inr(j.total)}*`,
      ].join("\n");
      const wa = `https://wa.me/${j.whatsapp}?text=${encodeURIComponent(msg)}`;
      setDone({ id: j.id, total: j.total, wa });
      setCart({}); setCheckout(false);
      window.open(wa, "_blank", "noopener");
    } catch { setErr(t("err")); } finally { setBusy(false); }
  };

  const valid = form.name.trim().length >= 2 && /^\d{10}$/.test(form.phone) && form.address.trim().length >= 8;
  const inp = "h-12 w-full rounded-xl border border-[#5B3A1E]/15 bg-white px-4 text-base outline-none focus:border-[#B7791F] focus:ring-4 focus:ring-[#B7791F]/15";

  const basket = (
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
          <button onClick={() => setCheckout(true)} disabled={!settings.isOpen} className="mt-2 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#3B2414] text-lg font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-50"><Truck className="size-5" /> {t("order")}</button>
        </div>
      )}
    </div>
  );

  return (
    <main className="min-h-screen bg-[#FBF6EE] pb-28 pt-40 text-[#3B2414] sm:pt-44">
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#B7791F]/12 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#8A5A12]"><Truck className="size-4" /> {t("badge")}</span>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="mt-3 max-w-2xl text-base text-[#5B3A1E]/75 sm:text-lg">{t("sub")}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
          <span className="rounded-full bg-white px-3.5 py-1.5 ring-1 ring-[#5B3A1E]/10">{t("delivery")}: {settings.deliveryCharge > 0 ? inr(settings.deliveryCharge) : t("free")}</span>
          {settings.freeAbove !== null && settings.deliveryCharge > 0 && <span className="rounded-full bg-emerald-50 px-3.5 py-1.5 text-emerald-800 ring-1 ring-emerald-200">{lang === "en" ? `${t("freeAbove")} ${inr(settings.freeAbove)}` : `${inr(settings.freeAbove)} ${t("freeAbove")}`}</span>}
          {settings.deliveryNote && <span className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 ring-1 ring-[#5B3A1E]/10"><MapPin className="size-4 text-[#B7791F]" />{settings.deliveryNote}</span>}
        </div>
        {!settings.isOpen && <p className="mt-5 rounded-2xl bg-amber-100 px-5 py-4 font-bold text-amber-900">{t("closed")}</p>}
      </section>

      <section className="mx-auto mt-8 grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-[1fr_340px]">
        {products.length === 0 ? <p className="rounded-3xl bg-white p-12 text-center text-[#5B3A1E]/60 ring-1 ring-[#5B3A1E]/10">{t("none")}</p> : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3">
            {products.map((p) => {
              const q = cart[p.id] ?? 0; const out = p.stock !== null && p.stock <= 0;
              return (
                <li key={p.id} className={`flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-[#5B3A1E]/10 transition hover:-translate-y-0.5 hover:shadow-lg ${out ? "opacity-60" : ""}`}>
                  <div className="relative aspect-square bg-gradient-to-br from-[#F6EAD7] to-[#EBD5B3]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.image ? <img src={p.image} alt={nm(p)} loading="lazy" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-6xl">🌴</span>}
                    {p.origin && <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#8A5A12] backdrop-blur">{p.origin}</span>}
                    {p.mrp && p.mrp > p.price && <span className="absolute right-2.5 top-2.5 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white">-{Math.round((1 - p.price / p.mrp) * 100)}%</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <p className="font-extrabold leading-snug">{nm(p)}</p>
                    <p className="text-xs text-[#5B3A1E]/60">{lang === "en" ? p.nameMr : p.nameEn} · {p.unit}</p>
                    {p.description && <p className="mt-1 line-clamp-2 text-xs text-[#5B3A1E]/70">{p.description}</p>}
                    <p className="mt-2 flex items-baseline gap-2"><span className="text-xl font-extrabold tabular-nums">{inr(p.price)}</span>{p.mrp && p.mrp > p.price && <span className="text-sm text-[#5B3A1E]/45 line-through">{inr(p.mrp)}</span>}</p>
                    {p.stock !== null && p.stock > 0 && p.stock <= 10 && <p className="text-xs font-bold text-amber-700">{t("only")} {p.stock} {t("left")}</p>}
                    <div className="mt-auto pt-3">
                      {out ? <p className="h-11 rounded-xl bg-[#5B3A1E]/8 text-center text-sm font-bold leading-[2.75rem] text-[#5B3A1E]/60">{t("out")}</p>
                        : q === 0 ? <button onClick={() => setQty(p.id, 1)} disabled={!settings.isOpen} className="h-11 w-full rounded-xl bg-[#B7791F] text-sm font-extrabold text-white hover:bg-[#3B2414] disabled:opacity-50">{t("add")}</button>
                        : (
                          <div className="flex h-11 items-center justify-between rounded-xl bg-[#3B2414] px-1.5 text-white">
                            <button onClick={() => setQty(p.id, q - 1)} aria-label="-" className="grid size-9 place-items-center rounded-lg hover:bg-white/15"><Minus className="size-4" /></button>
                            <span className="text-lg font-extrabold tabular-nums">{q}</span>
                            <button onClick={() => setQty(p.id, q + 1)} aria-label="+" className="grid size-9 place-items-center rounded-lg hover:bg-white/15"><Plus className="size-4" /></button>
                          </div>
                        )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <aside className="hidden lg:block"><div className="sticky top-28">{basket}</div></aside>
      </section>

      {/* phones: basket bar */}
      {count > 0 && !checkout && (
        <button onClick={() => setCheckout(true)} className="fixed inset-x-3 bottom-3 z-40 flex h-16 items-center justify-between rounded-2xl bg-[#3B2414] px-5 text-white shadow-2xl lg:hidden">
          <span className="flex items-center gap-2 font-bold"><ShoppingBag className="size-5" /> {count} · {t("order")}</span>
          <span className="text-xl font-extrabold tabular-nums">{inr(subtotal + delivery)}</span>
        </button>
      )}

      {checkout && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/50 p-3" onClick={() => setCheckout(false)}>
          <div className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-[#FBF6EE] p-5 shadow-2xl sm:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-extrabold">{t("checkout")}</h2><button onClick={() => setCheckout(false)} aria-label="Close" className="grid size-11 place-items-center rounded-full bg-white"><X className="size-5" /></button></div>
            <div className="lg:hidden">{basket}</div>
            <div className="mt-4 space-y-3">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("name")} className={inp} autoComplete="name" />
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder={t("phone")} inputMode="numeric" className={inp} autoComplete="tel" />
              <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder={t("address")} rows={3} className={inp + " h-auto py-3"} autoComplete="street-address" />
              <input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder={t("area")} className={inp} />
              <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder={t("note")} className={inp} />
              <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
              <p className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#5B3A1E]/80 ring-1 ring-[#5B3A1E]/10">💵 {t("pay")}</p>
              {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{err}</p>}
              <button onClick={submit} disabled={!valid || busy || lines.length === 0} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#3B2414] text-lg font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-50">
                {busy && <Loader2 className="size-5 animate-spin" />} {t("confirm")} · {inr(subtotal + delivery)}
              </button>
            </div>
          </div>
        </div>
      )}

      {done && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/50 p-3" onClick={() => setDone(null)}>
          <div className="w-full max-w-md rounded-[28px] bg-white p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <CheckCircle2 className="mx-auto size-16 text-emerald-600" />
            <h2 className="mt-3 text-2xl font-extrabold">{t("done")}</h2>
            <p className="mt-1 text-[#5B3A1E]/70">#{done.id} · {inr(done.total)}</p>
            <p className="mt-2 text-sm text-[#5B3A1E]/70">{t("doneSub")}</p>
            <a href={done.wa} target="_blank" rel="noreferrer" className="mt-5 flex h-14 items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-lg font-extrabold text-white"><MessageCircle className="size-5" /> {t("sendWa")}</a>
          </div>
        </div>
      )}
    </main>
  );
}
