"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, Loader2, MessageCircle, Search, TriangleAlert } from "lucide-react";
import { Link } from "@/i18n/routing";
import { inr, waUrl, type TrackIssue, type TrackStep } from "@/lib/khajurShared";

type L = "mr" | "en" | "hi";
type T = Record<L, string>;
const TX = {
  title: { mr: "माझी ऑर्डर कुठे आहे?", en: "Where is my order?", hi: "मेरा ऑर्डर कहाँ है?" },
  sub: { mr: "खजूर ऑर्डर नंबर आणि ऑर्डर देताना दिलेला मोबाईल नंबर टाका. लॉगिनची गरज नाही.", en: "Enter your dates order number and the mobile number you ordered with. No login needed.", hi: "खजूर ऑर्डर नंबर और ऑर्डर में दिया मोबाइल नंबर डालें। लॉगिन की ज़रूरत नहीं।" },
  order: { mr: "खजूर ऑर्डर नंबर", en: "Dates order number", hi: "खजूर ऑर्डर नंबर" },
  phone: { mr: "मोबाईल नंबर (10 अंकी)", en: "Mobile number (10 digits)", hi: "मोबाइल नंबर (10 अंक)" },
  go: { mr: "ऑर्डर पाहा", en: "Track order", hi: "ऑर्डर देखें" },
  badOrder: { mr: "खजूर ऑर्डर नंबर टाका.", en: "Enter your dates order number.", hi: "खजूर ऑर्डर नंबर डालें।" },
  badPhone: { mr: "10 अंकी मोबाईल नंबर टाका.", en: "Enter a 10-digit mobile number.", hi: "10 अंकों का मोबाइल नंबर डालें।" },
  notfound: { mr: "या नंबरची ऑर्डर सापडली नाही. ऑर्डर नंबर आणि मोबाईल नंबर तपासा.", en: "No order found. Check the order number and mobile number.", hi: "ऑर्डर नहीं मिला। ऑर्डर नंबर और मोबाइल नंबर जाँचें।" },
  busy: { mr: "खूप वेळा प्रयत्न झाले. थोड्या वेळाने पुन्हा पाहा.", en: "Too many tries. Please check again in a little while.", hi: "बहुत बार कोशिश हुई। थोड़ी देर बाद फिर देखें।" },
  server: { mr: "माहिती मिळाली नाही. पुन्हा प्रयत्न करा.", en: "Could not load the order. Please try again.", hi: "जानकारी नहीं मिली। फिर कोशिश करें।" },
  awb: { mr: "ट्रॅकिंग नंबर (Shadowfax)", en: "Tracking number (Shadowfax)", hi: "ट्रैकिंग नंबर (Shadowfax)" },
  courier: { mr: "Shadowfax वर पाहा", en: "View on Shadowfax", hi: "Shadowfax पर देखें" },
  total: { mr: "एकूण", en: "Total", hi: "कुल" },
  help: { mr: "WhatsApp वर विचारा", en: "Ask on WhatsApp", hi: "WhatsApp पर पूछें" },
  shop: { mr: "खजूर पाहा", en: "See dates", hi: "खजूर देखें" },
} satisfies Record<string, T>;
const STEP: Record<TrackStep, T> = {
  received: { mr: "ऑर्डर मिळाली", en: "Order received", hi: "ऑर्डर मिला" },
  paid: { mr: "पेमेंट मिळाले", en: "Payment received", hi: "भुगतान मिला" },
  confirmed: { mr: "ऑर्डर कन्फर्म, पॅकिंग सुरू", en: "Confirmed, being packed", hi: "ऑर्डर पक्का, पैकिंग जारी" },
  picked: { mr: "पार्सल कुरिअरने उचलले", en: "Picked up by courier", hi: "पार्सल कूरियर ने उठाया" },
  transit: { mr: "पार्सल वाटेत आहे", en: "On the way", hi: "पार्सल रास्ते में है" },
  ofd: { mr: "डिलिव्हरीसाठी निघाली", en: "Out for delivery", hi: "डिलीवरी के लिए निकला" },
  delivered: { mr: "पोहोचली", en: "Delivered", hi: "पहुँच गया" },
};
const ISSUE: Record<TrackIssue, T> = {
  cancelled: { mr: "ही ऑर्डर रद्द झाली आहे.", en: "This order was cancelled.", hi: "यह ऑर्डर रद्द हो गया है।" },
  unpaid: { mr: "पेमेंट मिळाल्याची नोंद अजून झालेली नाही. पैसे भरले असतील तर स्क्रीनशॉट WhatsApp वर पाठवा.", en: "Your payment is not recorded yet. If you have paid, send the screenshot on WhatsApp.", hi: "भुगतान अभी दर्ज नहीं हुआ है। पैसे भेजे हों तो स्क्रीनशॉट WhatsApp पर भेजें।" },
  contact: { mr: "कुरिअरला तुमच्याशी संपर्क करता आला नाही. फोन चालू ठेवा.", en: "The courier could not reach you. Please keep your phone on.", hi: "कूरियर आपसे संपर्क नहीं कर पाया। फ़ोन चालू रखें।" },
  date: { mr: "डिलिव्हरी दुसऱ्या दिवशी ठेवली आहे.", en: "Delivery has been moved to another day.", hi: "डिलीवरी दूसरे दिन रखी गई है।" },
  delayed: { mr: "डिलिव्हरीला थोडा उशीर होत आहे.", en: "Delivery is a little delayed.", hi: "डिलीवरी में थोड़ी देर हो रही है।" },
  returning: { mr: "पार्सल पोहोचवण्यात अडचण आली आहे. कृपया आम्हाला WhatsApp करा.", en: "There was a problem delivering the parcel. Please message us on WhatsApp.", hi: "पार्सल पहुँचाने में दिक्कत आई है। कृपया हमें WhatsApp करें।" },
};
type Found = { id: number; day: string; total: number; steps: TrackStep[]; at: number; issue: TrackIssue | null; awb: string | null; url: string | null; items: { name: string; unit: string; qty: number }[] };

/** Public page: order number + mobile number → where the order is. */
export function KhajurTrack({ locale, order, secret, whatsapp }: { locale: string; order: string; /** from our WhatsApp link: no mobile number needed */ secret: string; whatsapp: string }) {
  const lang: L = locale === "en" ? "en" : locale === "hi" ? "hi" : "mr";
  const [id, setId] = useState(order);
  const [phone, setPhone] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<T | null>(null);
  const [o, setO] = useState<Found | null>(null);
  const idRef = useRef<HTMLInputElement>(null), phoneRef = useRef<HTMLInputElement>(null), resRef = useRef<HTMLElement>(null);

  const find = async (who: { id: number; phone: string } | { id: number; key: string }) => {
    setBusy(true);
    try {
      const r = await fetch("/api/khajur-track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(who) });
      if (!r.ok) { setO(null); setErr(r.status === 429 ? TX.busy : r.status === 404 || r.status === 400 ? TX.notfound : TX.server); return; }
      setO(await r.json());
      if ("phone" in who) setTimeout(() => resRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 80);
    } catch { setErr(TX.server); } finally { setBusy(false); }
  };
  const asked = useRef(false);
  useEffect(() => {
    if (!order || !secret || asked.current) return;
    asked.current = true;
    const t = setTimeout(() => void find({ id: Number(order), key: secret }), 0);
    return () => { clearTimeout(t); asked.current = false; };
  }, [order, secret]);

  const look = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true); setErr(null);
    if (!id) { idRef.current?.focus(); return; }
    if (phone.length !== 10) { phoneRef.current?.focus(); return; }
    await find({ id: Number(id), phone });
  };

  const inp = "h-14 w-full rounded-xl border border-[#5B3A1E]/15 bg-white px-4 text-lg font-bold tabular-nums outline-none focus:border-[#B7791F] focus:ring-4 focus:ring-[#B7791F]/15";
  const lab = "mb-1 block text-sm font-bold text-[#5B3A1E]/80", bad = "mt-1 block text-sm font-bold text-red-700";
  return (
    <main className="min-h-screen bg-[#FBF6EE] px-4 pb-24 pt-32 text-[#3B2414] sm:pt-44">
      <div className="mx-auto flex max-w-lg flex-col">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{TX.title[lang]}</h1>
        <p className="mt-2 text-[#5B3A1E]/75">{secret && !err ? null : TX.sub[lang]}</p>

        <form onSubmit={look} noValidate className={`${secret && o ? "order-1 " : ""}mt-5 space-y-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#5B3A1E]/10`}>
          <label className="block"><span className={lab}>{TX.order[lang]}</span>
            <input ref={idRef} name="order" value={id} onChange={(e) => setId(e.target.value.replace(/\D/g, "").slice(0, 9))} inputMode="numeric" autoComplete="off" className={inp} />
            {tried && !id && <span role="alert" className={bad}>{TX.badOrder[lang]}</span>}</label>
          <label className="block"><span className={lab}>{TX.phone[lang]}</span>
            {/* a pasted +91 number keeps its last ten digits */}
            <input ref={phoneRef} name="phone" value={phone} onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); setPhone(d.length > 10 && d.startsWith("91") ? d.slice(2, 12) : d.slice(0, 10)); }} type="tel" inputMode="numeric" autoComplete="tel-national" className={inp} />
            {tried && phone.length !== 10 && <span role="alert" className={bad}>{TX.badPhone[lang]}</span>}</label>
          <button disabled={busy} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#3B2414] text-lg font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-60">{busy ? <Loader2 className="size-5 animate-spin" /> : <Search className="size-5" />} {TX.go[lang]}</button>
          {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{err[lang]}</p>}
        </form>

        {o && (
          <section ref={resRef} aria-live="polite" className="mt-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#5B3A1E]/10">
            <div className="flex items-baseline justify-between gap-3"><h2 className="text-xl font-extrabold">{TX.order[lang]} #{o.id}</h2><span className="text-sm text-[#5B3A1E]/60">{o.day}</span></div>
            {o.issue && <p className={`mt-3 flex gap-2 rounded-xl px-4 py-3 text-sm font-bold ${o.issue === "cancelled" || o.issue === "returning" ? "bg-red-50 text-red-700" : "bg-amber-100 text-amber-900"}`}><TriangleAlert className="mt-0.5 size-4 shrink-0" />{ISSUE[o.issue][lang]}</p>}
            {o.issue !== "cancelled" && (
              <ol className="mt-4">
                {o.steps.map((s, i) => {
                  const did = i <= o.at, now = i === o.at, last = i === o.steps.length - 1;
                  return (
                    <li key={s} aria-current={now ? "step" : undefined} className="flex gap-3">
                      <span className="flex flex-col items-center">
                        <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${did ? "bg-emerald-600 text-white" : "bg-[#5B3A1E]/8 text-[#5B3A1E]/50"} ${now ? "ring-4 ring-emerald-600/20" : ""}`}>{did ? <Check className="size-4" /> : i + 1}</span>
                        {!last && <span className={`min-h-5 w-0.5 flex-1 ${i < o.at ? "bg-emerald-600" : "bg-[#5B3A1E]/12"}`} />}
                      </span>
                      <span className={`pb-4 pt-0.5 ${now ? "text-lg font-extrabold leading-snug" : did ? "font-bold" : "text-[#5B3A1E]/50"}`}>{STEP[s][lang]}</span>
                    </li>
                  );
                })}
              </ol>
            )}
            {o.awb && (
              <div className="mt-1 rounded-xl bg-[#FBF6EE] px-4 py-3 text-sm">
                <p className="text-[#5B3A1E]/70">{TX.awb[lang]}</p><p className="select-all text-lg font-extrabold tabular-nums">{o.awb}</p>
                {o.url && <a href={o.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-bold text-[#8A5A12] underline">{TX.courier[lang]} <ExternalLink className="size-3.5" /></a>}
              </div>
            )}
            <ul className="mt-4 space-y-1 border-t border-[#5B3A1E]/10 pt-3 text-sm">{o.items.map((i, k) => <li key={k}>{i.name} <span className="text-[#5B3A1E]/60">({i.unit}) × {i.qty}</span></li>)}</ul>
            <p className="mt-2 flex justify-between font-extrabold"><span>{TX.total[lang]}</span><span className="tabular-nums">{inr(o.total)}</span></p>
            {whatsapp && <a href={waUrl(whatsapp, `नमस्कार, माझ्या खजूर ऑर्डर #${o.id} बद्दल विचारायचे आहे.`)} target="_blank" rel="noreferrer" className="mt-4 flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#25D366] font-extrabold text-white"><MessageCircle className="size-5" /> {TX.help[lang]}</a>}
          </section>
        )}
        <p className="order-2 mt-6 text-center"><Link href="/khajur" className="font-bold text-[#8A5A12] underline">{TX.shop[lang]}</Link></p>
      </div>
    </main>
  );
}
