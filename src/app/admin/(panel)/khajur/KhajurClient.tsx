"use client";

import { useTr } from "@/components/admin/Lang";
import { ToastOn } from "@/components/admin/toast";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Loader2, MapPin, MessageCircle, Pencil, Phone, Plus, Printer, RefreshCw, Truck, Wallet, X } from "lucide-react";
import { K_NEXT, K_PAY, K_STATUS, SFX_TEXT, customerMessage, trackingMessage, inr, mustPayFirst, paymentRequestMessage, waUrl, type KhajurStatus } from "@/lib/khajurShared";
import { courierAction, payAndShipAction, savePickupAction, markKhajurPaidAction, saveKhajurProductAction, saveKhajurSettingsAction, setKhajurStatusAction, toggleKhajurProductAction, type KState } from "./actions";
import { PhotoPicker } from "../fish/FishPhoto";

export type KOrder = {
  id: number; at: string; name: string; phone: string; pincode: string | null; city: string | null; address: string;
  awb: string | null; sfxStatus: string | null; sfxText: string | null; trackUrl: string | null; /** customer's tracking page */ link: string; area: string | null; note: string | null;
  subtotal: number; delivery: number; total: number; status: KhajurStatus; payMode: string; paid: number; cancelReason: string | null;
  items: { name: string; unit: string; qty: number; amount: number }[];
};

type Shipped = { o: KOrder; awb?: string; error?: string };
export function KhajurOrderList({ orders, upi, courier }: { orders: KOrder[]; upi: { upiId: string; upiName: string }; courier: { on: boolean; test: boolean } }) {
  const tr = useTr();
  const [res, setRes] = useState<Shipped | null>(null);
  const big = "flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 font-extrabold";
  return (
    <>
      {orders.length === 0 ? <p className="rounded-2xl bg-white p-12 text-center text-[#7A8794] shadow-sm ring-1 ring-[#172B3A]/8">{tr("या यादीत ऑर्डर नाही.")}</p> : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">{orders.map((o) => <KhajurOrderCard key={o.id} o={o} upi={upi} courier={courier} onShipped={setRes} />)}</ul>
      )}
      {res && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 px-3 pb-[calc(0.75rem+var(--sab))] pt-[calc(0.75rem+var(--sat))]">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-[26px] bg-white p-5 text-center shadow-2xl">
            <CheckCircle2 className="mx-auto size-12 text-emerald-600" />
            <h3 className="mt-2 text-lg font-extrabold">{tr("ऑर्डर #")}{res.o.id}{" "}{tr("कन्फर्म झाली")}</h3>
            {res.awb && <p className="mt-1 text-sm text-[#7A8794]">Shadowfax · <b className="text-[#172B3A]">{res.awb}</b></p>}
            {res.error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{tr("पार्सल बुक झाले नाही:")} {res.error}</p>}
            <div className="mt-4 space-y-2">
              <a href={waUrl(res.o.phone, res.awb ? trackingMessage({ id: res.o.id, name: res.o.name, awb: res.awb, url: null, link: res.o.link }) : customerMessage({ id: res.o.id, name: res.o.name, total: res.o.total, status: "confirmed", items: itemsText(res.o), link: res.o.link }))} target="_blank" rel="noreferrer" className={`${big} bg-[#25D366] text-white`}><MessageCircle className="size-5" /> {tr("ग्राहकाला WhatsApp पाठवा")}</a>
              {res.awb && <a href={`/api/khajur-label/${res.o.id}`} target="_blank" rel="noreferrer" className={`${big} bg-[#3B2414] text-white`}><Printer className="size-5" /> {tr("लेबल प्रिंट")}</a>}
              <button onClick={() => setRes(null)} className={`${big} ring-1 ring-[#172B3A]/12`}>{tr("बंद करा")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
const itemsText = (o: KOrder) => o.items.map((i) => `• ${i.name} (${i.unit}) × ${i.qty}`).join("\n");

function KhajurOrderCard({ o, upi, courier, onShipped }: { onShipped: (r: Shipped) => void; o: KOrder; upi: { upiId: string; upiName: string }; courier: { on: boolean; test: boolean } }) {
  const tr = useTr();
  const router = useRouter();
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const next = K_NEXT[o.status];
  const due = Math.max(0, o.total - o.paid);
  const go = (to: KhajurStatus, reason?: string) => {
    setErr("");
    // open WhatsApp first (inside the click, so the browser allows it), then save
    window.open(waUrl(o.phone, customerMessage({ id: o.id, name: o.name, total: o.total, status: to, items: itemsText(o), due, link: o.link })), "_blank", "noopener");
    start(async () => { const r = await setKhajurStatusAction(o.id, to, reason); if (!r.ok) setErr(r.error ?? ""); router.refresh(); });
  };
  const cancel = () => { const why = window.prompt(`${o.paid > 0 ? `${tr("ग्राहकाने {0} भरले आहेत, ते परत करावे लागतील.", inr(o.paid))}\n` : ""}${tr("ऑर्डर #{0} रद्द करण्याचे कारण:", o.id)}`); if (why === null) return; go("cancelled", why); };
  const unpaid = mustPayFirst(o);
  const quick = o.status === "new" && o.payMode !== "cod"; // the usual prepaid order: one press does everything
  const [quickOpen, setQuickOpen] = useState(false);
  const ships = courier.on && !!o.pincode;
  const ship = (what: "book" | "sync" | "unbook") => {
    const city = what === "book" && !o.city ? window.prompt(tr("ग्राहकाचे गाव / शहर लिहा:")) : undefined;
    if (city === null) return;
    setErr(""); start(async () => { const r = await courierAction(o.id, what, city); if (!r.ok) setErr(r.error ?? ""); router.refresh(); });
  };
  const sfx = o.sfxStatus ? SFX_TEXT[o.sfxStatus] : undefined;
  const canBook = courier.on && !o.awb && o.status === "confirmed" && due < 0.01 && !!o.pincode;
  const mini = "flex !min-h-0 h-9 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-bold ring-1 ring-[#172B3A]/10 disabled:opacity-60";
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address} ${o.area ?? ""} ${o.city ?? ""} ${o.pincode ?? ""}`.trim())}`;
  const st = K_STATUS[o.status];
  const steps: KhajurStatus[] = ["new", "confirmed", "out_for_delivery", "delivered"];
  const stepIdx = steps.indexOf(o.status);

  return (
    <li className={`flex flex-col rounded-3xl bg-white p-5 shadow-sm ring-1 ${o.status === "new" ? "ring-2 ring-sky-300" : "ring-[#172B3A]/8"} ${o.status === "cancelled" ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-extrabold">#{o.id} · {tr(o.name)}</p>
          <p className="text-xs font-semibold text-[#7A8794]">{o.at}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${st.cls}`}>{tr(st.t)}</span>
      </div>

      {o.status !== "cancelled" && (
        <div className="mt-3 flex items-center gap-1">
          {steps.map((s, i) => <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= stepIdx ? "bg-[#B7791F]" : "bg-[#172B3A]/8"}`} />)}
        </div>
      )}

      <div className="mt-3 rounded-2xl bg-[#FBF6EE] p-3 text-sm">
        <p className="flex items-start gap-1.5"><MapPin className="mt-0.5 size-4 shrink-0 text-[#B7791F]" /><span>{o.pincode && <b className="mr-1.5 rounded-md bg-white px-1.5 py-0.5 tabular-nums ring-1 ring-[#B7791F]/30">{tr("पिनकोड")} {o.pincode}</b>}{o.address}{o.area ? `, ${o.area}` : ""}{o.city ? `, ${o.city}` : ""}</span></p>
        {o.note && <p className="mt-1 text-xs text-[#7A8794]">{tr("टीप:")}{" "}{o.note}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          <a href={`tel:${o.phone}`} className="flex !min-h-0 h-8 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-bold ring-1 ring-[#172B3A]/10"><Phone className="size-3.5" /> {o.phone}</a>
          <a href={waUrl(o.phone, tr("नमस्कार {0}, ", o.name))} target="_blank" rel="noreferrer" className="flex !min-h-0 h-8 items-center gap-1 rounded-lg bg-[#25D366] px-2.5 text-xs font-bold text-white"><MessageCircle className="size-3.5" /> WhatsApp</a>
          <a href={map} target="_blank" rel="noreferrer" className="flex !min-h-0 h-8 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-bold ring-1 ring-[#172B3A]/10"><MapPin className="size-3.5" />{" "}{tr("नकाशा")}</a>
        </div>
      </div>

      <ul className="mt-3 space-y-1 text-sm">
        {o.items.map((i, k) => <li key={k} className="flex justify-between gap-2"><span>{tr(i.name)} <span className="text-[#7A8794]">({tr(i.unit)}) × {i.qty}</span></span><span className="font-bold tabular-nums">{inr(i.amount)}</span></li>)}
        {o.delivery > 0 && <li className="flex justify-between text-[#7A8794]"><span>{tr("डिलिव्हरी")}</span><span className="tabular-nums">{inr(o.delivery)}</span></li>}
      </ul>
      <div className="mt-2 flex items-center justify-between border-t border-[#172B3A]/8 pt-2">
        <span className="text-sm font-semibold text-[#7A8794]">{o.status === "cancelled" && o.paid > 0 ? <span className="font-bold text-red-600">{tr("रद्द — मिळालेले {0} परत करायचे", inr(o.paid))}</span> : o.paid >= o.total - 0.01 ? <span className="font-bold text-emerald-700">{tr("✓ पैसे मिळाले (")}{tr(K_PAY[o.payMode])})</span> : o.paid > 0 ? tr("मिळाले {0} · बाकी {1}", inr(o.paid), inr(due)) : o.status === "cancelled" ? tr("रद्द{0}", o.cancelReason ? `: ${o.cancelReason}` : "") : unpaid ? <span className="font-bold text-amber-700">{tr("पेमेंटची वाट पाहत आहे")}</span> : tr("पैसे बाकी")}</span>
        <span className="text-2xl font-extrabold tabular-nums">{inr(o.total)}</span>
      </div>

      {(o.awb || canBook) && (
        <div className="mt-3 rounded-2xl bg-[#F5F7FA] p-3 text-sm">
          {courier.test && <p className="mb-2 rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">{tr("Shadowfax टेस्ट मोड: खरे पार्सल उचलले जाणार नाही")}</p>}
          {o.awb ? (
            <>
              <p className="flex items-center gap-1.5 font-bold"><Truck className="size-4 shrink-0 text-[#B7791F]" /> Shadowfax · <span className="select-all tabular-nums">{o.awb}</span></p>
              <p className={`mt-0.5 text-xs font-bold ${sfx?.bad ? "text-red-600" : "text-[#7A8794]"}`}>{sfx ? tr(sfx.t) : o.sfxText}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button disabled={busy} onClick={() => ship("sync")} className={mini}><RefreshCw className={`size-3.5 ${busy ? "animate-spin" : ""}`} /> {tr("स्थिती तपासा")}</button>
                {o.status === "confirmed" && <a href={`/api/khajur-label/${o.id}`} target="_blank" rel="noreferrer" className={mini}><Printer className="size-3.5" /> {tr("लेबल प्रिंट")}</a>}
                {o.status !== "cancelled" && <a href={waUrl(o.phone, trackingMessage({ id: o.id, name: o.name, awb: o.awb, url: o.trackUrl, link: o.link }))} target="_blank" rel="noreferrer" className={mini}><MessageCircle className="size-3.5 text-[#25D366]" /> {tr("ट्रॅकिंग पाठवा")}</a>}
                {o.status === "confirmed" && <button disabled={busy} onClick={() => { if (window.confirm(tr("Shadowfax बुकिंग रद्द करायचे? ऑर्डर तशीच राहील."))) ship("unbook"); }} className={mini + " text-red-600"}><Ban className="size-3.5" /> {tr("बुकिंग रद्द")}</button>}
              </div>
            </>
          ) : (
            <>
            {o.sfxStatus === "unsure" && sfx && <p className="mb-2 text-xs font-bold text-red-600">{tr(sfx.t)}</p>}
            <button disabled={busy} onClick={() => ship("book")} className="flex !min-h-0 h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#B7791F] px-4 text-sm font-extrabold text-white hover:bg-[#3B2414] disabled:opacity-60">{busy ? <Loader2 className="size-4 animate-spin" /> : <Truck className="size-4" />} {tr("Shadowfax ने पाठवा")}</button>
            </>
          )}
        </div>
      )}

      {o.status !== "cancelled" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {quick && <button disabled={busy} onClick={() => setQuickOpen(true)} className="flex !min-h-0 h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3B2414] px-4 font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-60"><Truck className="size-5" /> {unpaid ? (ships ? tr("पैसे मिळाले, पार्सल पाठवा") : tr("पैसे मिळाले, कन्फर्म करा")) : ships ? tr("कन्फर्म करा, पार्सल पाठवा") : tr("ऑर्डर कन्फर्म करा")}</button>}
          {unpaid && o.status !== "delivered" && <a href={waUrl(o.phone, paymentRequestMessage({ id: o.id, name: o.name, due, ...upi }))} target="_blank" rel="noreferrer" className="flex !min-h-0 h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#25D366] px-4 text-sm font-extrabold text-white"><MessageCircle className="size-4" /> {tr("पेमेंट मागा")}</a>}
          {next && !quick && !(o.awb && o.status === "confirmed") && !(unpaid && o.status !== "out_for_delivery") && <button disabled={busy} onClick={() => go(next.to)} className="flex !min-h-0 h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#3B2414] px-4 text-sm font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-60">{busy ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} {tr(next.label)}</button>}
          {due > 0 && <button onClick={() => setPayOpen(true)} className={`flex !min-h-0 h-11 items-center gap-2 rounded-xl px-4 text-sm font-extrabold ${quick ? "ring-1 ring-[#172B3A]/12" : "bg-emerald-600 text-white hover:brightness-110"}`}><Wallet className="size-4" />{" "}{quick ? tr("फक्त पैसे नोंदवा") : tr("पैसे मिळाले")}</button>}
          {o.status !== "delivered" && <button disabled={busy} onClick={cancel} aria-label={tr("रद्द")} title={tr("ऑर्डर रद्द करा")} className="grid size-11 !min-h-0 place-items-center rounded-xl text-red-600 ring-1 ring-red-200 hover:bg-red-50"><Ban className="size-4" /></button>}
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-sm font-bold text-red-600">{err}</p>}
      {payOpen && <PayDialog id={o.id} total={o.total} paid={o.paid} cod={o.payMode === "cod"} onClose={() => setPayOpen(false)} />}
      {quickOpen && <QuickDialog o={o} unpaid={unpaid} ships={ships} onClose={() => setQuickOpen(false)} onShipped={onShipped} />}
    </li>
  );
}

/** «Is the money in your account?» → recorded, confirmed and booked in one go. */
function QuickDialog({ o, unpaid, ships, onClose, onShipped }: { o: KOrder; unpaid: boolean; ships: boolean; onClose: () => void; onShipped: (r: Shipped) => void }) {
  const tr = useTr();
  const router = useRouter();
  const [mode, setMode] = useState<"upi" | "cash">("upi");
  const [city, setCity] = useState("");
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  const needCity = ships && !o.city;
  const run = () => start(async () => {
    const r = await payAndShipAction(o.id, unpaid ? mode : null, needCity ? city : undefined).catch(() => ({ ok: false, error: tr("बदल सेव्ह झाला नाही") }));
    if (!r.ok) { setErr(r.error ?? ""); router.refresh(); return; }
    onShipped({ o, ...r }); onClose(); router.refresh();
  });
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 px-3 pb-[calc(0.75rem+var(--sab))] pt-[calc(0.75rem+var(--sat))]" onClick={() => { if (!busy) onClose(); }}>
      <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-[26px] bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h3 className="text-lg font-extrabold">{tr("ऑर्डर #")}{o.id}</h3><button onClick={onClose} disabled={busy} aria-label="Close" className="grid size-10 place-items-center rounded-full bg-[#F3F1EC]"><X className="size-5" /></button></div>
        <p className="mt-1 text-4xl font-extrabold tabular-nums">{inr(o.total)}</p>
        {unpaid && <>
          <p className="mt-1 text-sm font-semibold text-amber-800">{tr("पूर्ण रक्कम खात्यात आली आहे का ते आधी UPI ॲप किंवा बँकेत तपासा.")}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">{(["upi", "cash"] as const).map((m) => <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`!min-h-0 h-12 rounded-xl text-sm font-extrabold ring-1 ${mode === m ? "bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600" : "bg-white ring-[#172B3A]/12"}`}>{m === "upi" ? "UPI" : tr("दुकानात रोख")}</button>)}</div>
        </>}
        {needCity && <label className="mt-3 block"><span className="mb-1 block text-xs font-semibold text-[#7A8794]">{tr("ग्राहकाचे गाव / शहर लिहा:")}</span><input value={city} onChange={(e) => setCity(e.target.value)} maxLength={50} className="h-12 w-full rounded-xl border border-[#172B3A]/12 px-3 outline-none focus:border-[#B7791F]" /></label>}
        {err && <p role="alert" className="mt-2 text-sm font-bold text-red-600">{err}</p>}
        <button disabled={busy || (needCity && city.trim().length < 2)} onClick={run} className="mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-3 font-extrabold text-white hover:brightness-110 disabled:opacity-60">{busy && <Loader2 className="size-5 animate-spin" />} {unpaid ? (ships ? tr("हो, पैसे आले. पार्सल पाठवा") : tr("हो, पैसे आले. कन्फर्म करा")) : ships ? tr("कन्फर्म करा, पार्सल पाठवा") : tr("ऑर्डर कन्फर्म करा")}</button>
      </div>
    </div>
  );
}

function PayDialog({ id, total, paid, cod, onClose }: { id: number; total: number; paid: number; /** an older cash-on-delivery order */ cod: boolean; onClose: () => void }) {
  const tr = useTr();
  const router = useRouter();
  const [mode, setMode] = useState<"cod" | "upi" | "cash">(cod ? "cod" : "upi");
  const [amt, setAmt] = useState(String(total));
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  const seg = (on: boolean) => `!min-h-0 h-12 rounded-xl text-sm font-extrabold ring-1 ${on ? "bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600" : "bg-white ring-[#172B3A]/12"}`;
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 px-3 pb-[calc(0.75rem+var(--sab))] pt-[calc(0.75rem+var(--sat))]" onClick={onClose}>
      <div className="w-full max-w-sm rounded-[26px] bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-extrabold">{tr("ऑर्डर #")}{id}{" "}{tr("— पैसे मिळाले")}</h3><button onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full bg-[#F3F1EC]"><X className="size-5" /></button></div>
        <div className={`grid gap-2 ${cod ? "grid-cols-3" : "grid-cols-2"}`}>{(cod ? (["cod", "upi", "cash"] as const) : (["upi", "cash"] as const)).map((m) => <button key={m} onClick={() => setMode(m)} className={seg(mode === m)}>{m === "cod" ? tr("डिलिव्हरीवर रोख") : m === "upi" ? "UPI" : tr("दुकानात रोख")}</button>)}</div>
        <label className="mt-3 block"><span className="mb-1 block text-xs font-semibold text-[#7A8794]">{tr("मिळालेली एकूण रक्कम (₹)")}{paid > 0 ? tr(" · आधी {0}", inr(paid)) : ""}</span>
          <input value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" className="h-14 w-full rounded-xl border border-[#172B3A]/12 px-4 text-2xl font-extrabold tabular-nums outline-none focus:border-emerald-600" /></label>
        {err && <p className="mt-2 text-sm font-bold text-red-600">{err}</p>}
        <button disabled={busy} onClick={() => start(async () => { const r = await markKhajurPaidAction(id, mode, Number(amt) || 0); if (!r.ok) { setErr(r.error ?? ""); return; } router.refresh(); onClose(); })}
          className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-lg font-extrabold text-white hover:brightness-110">{busy && <Loader2 className="size-5 animate-spin" />}{" "}{tr("नोंदवा ·")}{" "}{inr(Number(amt) || 0)}</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ products */
export type KProductRow = { id: number; nameMr: string; nameEn: string; origin: string | null; description: string | null; unit: string; price: number; mrp: number | null; stock: number | null; image: string | null; active: boolean; weightG: number | null };

export function KhajurProductDialog({ p, onClose }: { p: KProductRow | null; onClose: () => void }) {
  const tr = useTr();
  const fileRef = useRef<HTMLInputElement>(null);
  const [st, action, pending] = useActionState<KState, FormData>(async (prev, f) => { const r = await saveKhajurProductAction(p?.id ?? null, prev, f); if (r.ok) onClose(); return r; }, {});
  const setPhoto = (f: File | null) => { if (!fileRef.current) return; const dt = new DataTransfer(); if (f) dt.items.add(f); fileRef.current.files = dt.files; };
  const inp = "h-12 w-full rounded-xl border border-[#172B3A]/12 bg-white px-3.5 text-base outline-none focus:border-[#B7791F] focus:ring-4 focus:ring-[#B7791F]/15";
  const l = "mb-1.5 block text-xs font-semibold text-[#7A8794]";
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 px-3 pb-[calc(0.75rem+var(--sab))] pt-[calc(0.75rem+var(--sat))]" onClick={onClose}>
      <form action={action} className="max-h-[calc(94dvh-var(--sat)-var(--sab))] w-full max-w-xl overflow-y-auto rounded-[26px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between border-b border-[#172B3A]/8 pb-4"><h2 className="text-xl font-extrabold">{p ? tr("बदला · {0}", p.nameMr) : tr("🌴 नवीन खजूर जोडा")}</h2><button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full bg-[#F3F1EC]"><X className="size-5" /></button></div>
        <div className="mb-4 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p?.image && <img src={p.image} alt="" className="size-24 rounded-2xl object-cover ring-1 ring-[#172B3A]/10" />}
          <PhotoPicker onChange={setPhoto} />
        </div>
        <input ref={fileRef} type="file" name="image" accept="image/*" className="hidden" tabIndex={-1} aria-hidden />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className={l}>{tr("नाव (मराठी)")}</span><input name="nameMr" defaultValue={p?.nameMr} required className={inp} placeholder={tr("उदा. अजवा खजूर")} /></label>
          <label className="block"><span className={l}>Name (English)</span><input name="nameEn" defaultValue={p?.nameEn} required className={inp} placeholder="e.g. Ajwa Dates" /></label>
          <label className="block"><span className={l}>{tr("देश / प्रकार (ऐच्छिक)")}</span><input name="origin" defaultValue={p?.origin ?? ""} className={inp} placeholder={tr("उदा. सौदी अरेबिया")} /></label>
          <label className="block"><span className={l}>{tr("पॅक / वजन")}</span><input name="unit" defaultValue={p?.unit ?? "500 ग्रॅम"} required list="k-units" className={inp} /></label>
          <datalist id="k-units"><option value="250 ग्रॅम" /><option value="500 ग्रॅम" /><option value="1 kg" /><option value="1 kg बॉक्स" /><option value="5 kg" /></datalist>
          <label className="block"><span className={l}>{tr("विक्री भाव (₹)")}</span><input name="price" type="number" min="0" step="0.01" defaultValue={p?.price ?? ""} required className={inp + " text-lg font-extrabold"} /></label>
          <label className="block"><span className={l}>{tr("MRP (₹, ऐच्छिक — सूट दिसेल)")}</span><input name="mrp" type="number" min="0" step="0.01" defaultValue={p?.mrp ?? ""} className={inp} /></label>
          <label className="block"><span className={l}>{tr("स्टॉक (नग, ऐच्छिक)")}</span><input name="stock" type="number" min="0" step="1" defaultValue={p?.stock ?? ""} className={inp} placeholder={tr("रिकामे = मोजत नाही")} /></label>
          <label className="block"><span className={l}>{tr("पॅकिंगसह वजन (ग्रॅम, कुरिअरसाठी)")}</span><input name="weightG" type="number" min="1" max="50000" step="1" defaultValue={p?.weightG ?? ""} className={inp} /></label>
          <label className="block sm:col-span-2"><span className={l}>{tr("थोडक्यात माहिती (ऐच्छिक)")}</span><input name="description" defaultValue={p?.description ?? ""} maxLength={300} className={inp} placeholder={tr("उदा. मऊ, गोड, मोठ्या आकाराचे")} /></label>
        </div>
        {st.error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{st.error}</p>}
        <button disabled={pending} className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#3B2414] text-lg font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-60">{pending && <Loader2 className="size-5 animate-spin" />} {p ? tr("सेव्ह करा") : tr("खजूर जोडा")}</button>
      </form>
    </div>
  );
}

export function KhajurProducts({ products }: { products: KProductRow[] }) {
  const tr = useTr();
  const [edit, setEdit] = useState<KProductRow | null | "new">(null);
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{tr("खजूर प्रकार (")}{products.length})</h2>
        <button onClick={() => setEdit("new")} className="flex h-12 items-center gap-2 rounded-xl bg-[#3B2414] px-5 font-extrabold text-white hover:bg-[#B7791F]"><Plus className="size-5" />{" "}{tr("नवीन खजूर")}</button>
      </div>
      {products.length === 0 ? <p className="rounded-2xl bg-white p-12 text-center text-[#7A8794] ring-1 ring-[#172B3A]/8">{tr("अजून खजूर जोडलेले नाहीत. «नवीन खजूर» दाबा.")}</p> : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id} className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8 ${p.active ? "" : "opacity-55"}`}>
              <div className="relative aspect-square bg-gradient-to-br from-[#F6EAD7] to-[#EBD5B3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.image ? <img src={p.image} alt={tr(p.nameMr)} className="size-full object-cover" /> : <span className="grid size-full place-items-center text-5xl">🌴</span>}
                {!p.active && <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">{tr("वेबसाइटवर लपवलेला")}</span>}
              </div>
              <div className="flex flex-1 flex-col p-3">
                <p className="font-extrabold leading-tight">{tr(p.nameMr)}</p>
                <p className="text-xs text-[#7A8794]">{p.nameEn} · {tr(p.unit)}{p.origin ? ` · ${p.origin}` : ""}</p>
                <p className="mt-1.5 text-lg font-extrabold tabular-nums">{inr(p.price)}{p.mrp && p.mrp > p.price && <span className="ml-1.5 text-sm font-semibold text-[#7A8794] line-through">{inr(p.mrp)}</span>}</p>
                <p className={`text-xs font-bold ${p.stock === null ? "text-[#7A8794]" : p.stock <= 0 ? "text-red-600" : p.stock <= 10 ? "text-amber-700" : "text-emerald-700"}`}>{p.stock === null ? tr("स्टॉक मोजत नाही") : p.stock <= 0 ? tr("संपले") : tr("स्टॉक: {0}", p.stock)}</p>
                {!p.weightG && <p className="text-xs font-bold text-amber-700">{tr("कुरिअरसाठी वजन भरा")}</p>}
                <div className="mt-auto flex gap-2 pt-3">
                  <button onClick={() => setEdit(p)} className="flex !min-h-0 h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#3B2414]/8 text-sm font-bold hover:bg-[#3B2414]/15"><Pencil className="size-3.5" />{" "}{tr("बदला")}</button>
                  <button onClick={() => start(async () => { await toggleKhajurProductAction(p.id); router.refresh(); })} className="!min-h-0 h-9 rounded-lg px-3 text-xs font-bold ring-1 ring-[#172B3A]/12 hover:bg-[#172B3A]/5">{p.active ? tr("लपवा") : tr("दाखवा")}</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {edit && <KhajurProductDialog key={edit === "new" ? "new" : edit.id} p={edit === "new" ? null : edit} onClose={() => { setEdit(null); router.refresh(); }} />}
    </>
  );
}

export function KhajurSettingsForm({ s }: { s: { whatsapp: string; deliveryCharge: number; freeAbove: number | null; deliveryNote: string; isOpen: boolean; upiId: string; upiName: string } }) {
  const tr = useTr();
  const [st, action, pending] = useActionState<KState, FormData>(saveKhajurSettingsAction, {});
  const inp = "h-11 w-full rounded-xl border border-[#172B3A]/12 bg-white px-3 outline-none focus:border-[#B7791F]";
  const l = "mb-1 block text-xs font-semibold text-[#7A8794]";
  return (
    <form action={action} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8 sm:grid-cols-2 lg:grid-cols-5">
      <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#FBF6EE] px-3 lg:col-span-1"><input type="checkbox" name="isOpen" defaultChecked={s.isOpen} className="size-5 accent-[#B7791F]" /><span className="text-sm font-extrabold">{tr("ऑनलाइन ऑर्डर चालू")}</span></label>
      <label className="block"><span className={l}>{tr("ऑर्डर येणारा WhatsApp")}</span><input name="whatsapp" defaultValue={s.whatsapp} className={inp} /></label>
      <label className="block"><span className={l}>{tr("डिलिव्हरी चार्ज (₹)")}</span><input name="deliveryCharge" type="number" min="0" defaultValue={s.deliveryCharge} className={inp} /></label>
      <label className="block"><span className={l}>{tr("इतक्या वर मोफत डिलिव्हरी (₹)")}</span><input name="freeAbove" type="number" min="0" defaultValue={s.freeAbove ?? ""} placeholder={tr("उदा. 999")} className={inp} /></label>
      <label className="block"><span className={l}>{tr("डिलिव्हरी माहिती")}</span><input name="deliveryNote" defaultValue={s.deliveryNote} maxLength={200} placeholder={tr("उदा. कराड शहरात 24 तासांत")} className={inp} /></label>
      <label className="block lg:col-span-2"><span className={l}>{tr("पैसे घेण्याचा UPI ID")}</span><input name="upiId" defaultValue={s.upiId} maxLength={200} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="name@bank" className={inp} /></label>
      <label className="block lg:col-span-2"><span className={l}>{tr("UPI वर दिसणारे नाव (ऐच्छिक)")}</span><input name="upiName" defaultValue={s.upiName} maxLength={80} className={inp} /></label>
      <p className={`self-center text-xs font-semibold sm:col-span-2 lg:col-span-5 ${s.upiId ? "text-[#7A8794]" : "text-amber-700"}`}>{s.upiId ? tr("ग्राहकाला ऑर्डरनंतर हा UPI ID आणि रक्कम दिसते. पैसे खात्यात आल्याची खात्री करून «पैसे मिळाले» दाबा.") : tr("UPI ID भरलेला नाही — तोपर्यंत ग्राहकाला पेमेंटची माहिती WhatsApp वर पाठवावी लागेल.")}</p>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-5">
        <button disabled={pending} className="h-11 rounded-xl bg-[#3B2414] px-6 text-sm font-extrabold text-white hover:bg-[#B7791F]">{pending && <Loader2 className="mr-1 inline size-4 animate-spin" />}{tr("सेटिंग्ज सेव्ह करा")}</button>
        <ToastOn st={st} />{st.ok && <span className="text-sm font-bold text-emerald-700">{st.ok}</span>}{st.error && <span className="text-sm font-bold text-red-600">{st.error}</span>}
      </div>
    </form>
  );
}

/** Where Shadowfax collects the parcels. Saving also asks Shadowfax whether it serves that pincode. */
export function KhajurPickupForm({ p, on, test }: { p: { name: string; contact: string; address: string; city: string; pincode: string }; on: boolean; test: boolean }) {
  const tr = useTr();
  const [st, action, pending] = useActionState<KState, FormData>(savePickupAction, {});
  const inp = "h-11 w-full rounded-xl border border-[#172B3A]/12 bg-white px-3 outline-none focus:border-[#B7791F]";
  const l = "mb-1 block text-xs font-semibold text-[#7A8794]";
  return (
    <form action={action} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8 sm:grid-cols-2 lg:grid-cols-4">
      {(!on || test) && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900 sm:col-span-2 lg:col-span-4">{on ? tr("Shadowfax टेस्ट मोड: खरे पार्सल उचलले जाणार नाही") : tr("Shadowfax जोडलेले नाही")}</p>}
      <label className="block"><span className={l}>{tr("संपर्क नाव")}</span><input name="name" defaultValue={p.name} required maxLength={100} className={inp} /></label>
      <label className="block"><span className={l}>{tr("मोबाईल (10 अंकी)")}</span><input name="contact" type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} defaultValue={p.contact} required className={inp} /></label>
      <label className="block"><span className={l}>{tr("गाव / शहर")}</span><input name="city" defaultValue={p.city} required maxLength={50} className={inp} /></label>
      <label className="block"><span className={l}>{tr("पिनकोड")}</span><input name="pincode" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} defaultValue={p.pincode} required className={inp} /></label>
      <label className="block sm:col-span-2 lg:col-span-4"><span className={l}>{tr("पूर्ण पत्ता")}</span><input name="address" defaultValue={p.address} required minLength={8} maxLength={250} className={inp} /></label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
        <button disabled={pending} className="h-11 rounded-xl bg-[#3B2414] px-6 text-sm font-extrabold text-white hover:bg-[#B7791F]">{pending && <Loader2 className="mr-1 inline size-4 animate-spin" />}{tr("पत्ता सेव्ह करा")}</button>
        {st.ok && <span className="text-sm font-bold text-emerald-700">{st.ok}</span>}{st.error && <span role="alert" className="text-sm font-bold text-red-600">{st.error}</span>}
      </div>
    </form>
  );
}
