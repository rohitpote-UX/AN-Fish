"use client";

import { ToastOn } from "@/components/admin/toast";

import { startTransition, useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Loader2, MapPin, MessageCircle, Pencil, Phone, Plus, Wallet, X } from "lucide-react";
import { K_NEXT, K_PAY, K_STATUS, customerMessage, inr, waUrl, type KhajurStatus } from "@/lib/khajurShared";
import { markKhajurPaidAction, saveKhajurProductAction, saveKhajurSettingsAction, setKhajurStatusAction, toggleKhajurProductAction, type KState } from "./actions";
import { PhotoPicker } from "../fish/FishPhoto";

export type KOrder = {
  id: number; at: string; name: string; phone: string; address: string; area: string | null; note: string | null;
  subtotal: number; delivery: number; total: number; status: KhajurStatus; payMode: string; paid: number; cancelReason: string | null;
  items: { name: string; unit: string; qty: number; amount: number }[];
};

export function KhajurOrderCard({ o }: { o: KOrder }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const next = K_NEXT[o.status];
  const itemsText = o.items.map((i) => `• ${i.name} (${i.unit}) × ${i.qty}`).join("\n");
  const go = (to: KhajurStatus, reason?: string) => {
    setErr("");
    // open WhatsApp first (inside the click, so the browser allows it), then save
    window.open(waUrl(o.phone, customerMessage({ id: o.id, name: o.name, total: o.total, status: to, items: itemsText })), "_blank", "noopener");
    start(async () => { const r = await setKhajurStatusAction(o.id, to, reason); if (!r.ok) setErr(r.error ?? ""); router.refresh(); });
  };
  const refund = (mode: "cash" | "upi") => {
    if (!window.confirm(`ऑर्डर #${o.id}: ${inr(o.paid)} ग्राहकाला परत दिले?`)) return;
    setErr("");
    start(async () => { const r = await markKhajurPaidAction(o.id, mode, 0); if (!r.ok) setErr(r.error ?? ""); router.refresh(); });
  };
  const cancel = () => { const why = window.prompt(`ऑर्डर #${o.id} रद्द करण्याचे कारण:`); if (why === null) return; go("cancelled", why); };
  const due = Math.max(0, o.total - o.paid);
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address} ${o.area ?? ""}`)}`;
  const st = K_STATUS[o.status];
  const steps: KhajurStatus[] = ["new", "confirmed", "out_for_delivery", "delivered"];
  const stepIdx = steps.indexOf(o.status);

  return (
    <li className={`flex flex-col rounded-3xl bg-white p-5 shadow-sm ring-1 ${o.status === "new" ? "ring-2 ring-sky-300" : "ring-[#172B3A]/8"} ${o.status === "cancelled" ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-extrabold">#{o.id} · {o.name}</p>
          <p className="text-xs font-semibold text-[#7A8794]">{o.at}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${st.cls}`}>{st.t}</span>
      </div>

      {o.status !== "cancelled" && (
        <div className="mt-3 flex items-center gap-1">
          {steps.map((s, i) => <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= stepIdx ? "bg-[#B7791F]" : "bg-[#172B3A]/8"}`} />)}
        </div>
      )}

      <div className="mt-3 rounded-2xl bg-[#FBF6EE] p-3 text-sm">
        <p className="flex items-start gap-1.5"><MapPin className="mt-0.5 size-4 shrink-0 text-[#B7791F]" /><span>{o.address}{o.area ? `, ${o.area}` : ""}</span></p>
        {o.note && <p className="mt-1 text-xs text-[#7A8794]">टीप: {o.note}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          <a href={`tel:${o.phone}`} className="flex !min-h-0 h-8 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-bold ring-1 ring-[#172B3A]/10"><Phone className="size-3.5" /> {o.phone}</a>
          <a href={waUrl(o.phone, `नमस्कार ${o.name}, `)} target="_blank" rel="noreferrer" className="flex !min-h-0 h-8 items-center gap-1 rounded-lg bg-[#25D366] px-2.5 text-xs font-bold text-white"><MessageCircle className="size-3.5" /> WhatsApp</a>
          <a href={map} target="_blank" rel="noreferrer" className="flex !min-h-0 h-8 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-bold ring-1 ring-[#172B3A]/10"><MapPin className="size-3.5" /> नकाशा</a>
        </div>
      </div>

      <ul className="mt-3 space-y-1 text-sm">
        {o.items.map((i, k) => <li key={k} className="flex justify-between gap-2"><span>{i.name} <span className="text-[#7A8794]">({i.unit}) × {i.qty}</span></span><span className="font-bold tabular-nums">{inr(i.amount)}</span></li>)}
        {o.delivery > 0 && <li className="flex justify-between text-[#7A8794]"><span>डिलिव्हरी</span><span className="tabular-nums">{inr(o.delivery)}</span></li>}
      </ul>
      <div className="mt-2 flex items-center justify-between border-t border-[#172B3A]/8 pt-2">
        <span className="text-sm font-semibold text-[#7A8794]">{o.status === "cancelled" && o.paid > 0 ? <span className="font-bold text-red-600">रद्द · {inr(o.paid)} परत करायचे</span> : o.paid >= o.total - 0.01 ? <span className="font-bold text-emerald-700">✓ पैसे मिळाले ({K_PAY[o.payMode]})</span> : o.paid > 0 ? `मिळाले ${inr(o.paid)} · बाकी ${inr(due)}` : o.status === "cancelled" ? `रद्द${o.cancelReason ? `: ${o.cancelReason}` : ""}` : "पैसे बाकी"}</span>
        <span className="text-2xl font-extrabold tabular-nums">{inr(o.total)}</span>
      </div>

      {o.status !== "cancelled" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {next && <button disabled={busy} onClick={() => go(next.to)} className="flex !min-h-0 h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#3B2414] px-4 text-sm font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-60">{busy ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} {next.label}</button>}
          {due > 0 && <button onClick={() => setPayOpen(true)} className="flex !min-h-0 h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white hover:brightness-110"><Wallet className="size-4" /> पैसे मिळाले</button>}
          {o.status !== "delivered" && <button disabled={busy} onClick={cancel} aria-label="रद्द" title="ऑर्डर रद्द करा" className="grid size-11 !min-h-0 place-items-center rounded-xl text-red-600 ring-1 ring-red-200 hover:bg-red-50"><Ban className="size-4" /></button>}
        </div>
      )}
      {o.status === "cancelled" && o.paid > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {([["cash", "रोख परत दिले"], ["upi", "UPI ने परत दिले"]] as const).map(([m, label]) => (
            <button key={m} disabled={busy} onClick={() => refund(m)} className="flex !min-h-0 h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-extrabold text-white hover:brightness-110 disabled:opacity-60"><Wallet className="size-4" /> {label}</button>
          ))}
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-sm font-bold text-red-600">{err}</p>}
      {payOpen && <PayDialog id={o.id} total={o.total} paid={o.paid} onClose={() => setPayOpen(false)} />}
    </li>
  );
}

function PayDialog({ id, total, paid, onClose }: { id: number; total: number; paid: number; onClose: () => void }) {
  const router = useRouter();
  const [mode, setMode] = useState<"cod" | "upi" | "cash">("cod");
  const [amt, setAmt] = useState(String(total));
  const [busy, start] = useTransition();
  const [err, setErr] = useState("");
  const seg = (on: boolean) => `!min-h-0 h-12 rounded-xl text-sm font-extrabold ring-1 ${on ? "bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600" : "bg-white ring-[#172B3A]/12"}`;
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-3" onClick={onClose}>
      <div className="w-full max-w-sm rounded-[26px] bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-extrabold">ऑर्डर #{id} — पैसे मिळाले</h3><button onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full bg-[#F3F1EC]"><X className="size-5" /></button></div>
        <div className="grid grid-cols-3 gap-2">{(["cod", "upi", "cash"] as const).map((m) => <button key={m} onClick={() => setMode(m)} className={seg(mode === m)}>{m === "cod" ? "डिलिव्हरीवर रोख" : m === "upi" ? "UPI" : "दुकानात रोख"}</button>)}</div>
        <label className="mt-3 block"><span className="mb-1 block text-xs font-semibold text-[#7A8794]">मिळालेली एकूण रक्कम (₹){paid > 0 ? ` · आधी ${inr(paid)}` : ""}</span>
          <input value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" className="h-14 w-full rounded-xl border border-[#172B3A]/12 px-4 text-2xl font-extrabold tabular-nums outline-none focus:border-emerald-600" /></label>
        {err && <p className="mt-2 text-sm font-bold text-red-600">{err}</p>}
        <button disabled={busy} onClick={() => start(async () => { const r = await markKhajurPaidAction(id, mode, Number(amt) || 0); if (!r.ok) { setErr(r.error ?? ""); return; } router.refresh(); onClose(); })}
          className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-lg font-extrabold text-white hover:brightness-110">{busy && <Loader2 className="size-5 animate-spin" />} नोंदवा · {inr(Number(amt) || 0)}</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ products */
export type KProductRow = { id: number; nameMr: string; nameEn: string; origin: string | null; description: string | null; unit: string; price: number; mrp: number | null; stock: number | null; image: string | null; active: boolean };

export function KhajurProductDialog({ p, onClose }: { p: KProductRow | null; onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [st, action, pending] = useActionState<KState, FormData>(async (prev, f) => { const r = await saveKhajurProductAction(p?.id ?? null, prev, f); if (r.ok) onClose(); return r; }, {});
  const setPhoto = (f: File | null) => { if (!fileRef.current) return; const dt = new DataTransfer(); if (f) dt.items.add(f); fileRef.current.files = dt.files; };
  const inp = "h-12 w-full rounded-xl border border-[#172B3A]/12 bg-white px-3.5 text-base outline-none focus:border-[#B7791F] focus:ring-4 focus:ring-[#B7791F]/15";
  const l = "mb-1.5 block text-xs font-semibold text-[#7A8794]";
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-3" onClick={onClose}>
      {/* onSubmit, not action=: React would clear the typed values when the save is refused */}
      <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => action(f)); }} className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-[26px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <input type="hidden" name="seenStock" value={st.stockNow ?? p?.stock ?? ""} />
        <div className="mb-4 flex items-center justify-between border-b border-[#172B3A]/8 pb-4"><h2 className="text-xl font-extrabold">{p ? `बदला · ${p.nameMr}` : "🌴 नवीन खजूर जोडा"}</h2><button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full bg-[#F3F1EC]"><X className="size-5" /></button></div>
        <div className="mb-4 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p?.image && <img src={p.image} alt="" className="size-24 rounded-2xl object-cover ring-1 ring-[#172B3A]/10" />}
          <PhotoPicker onChange={setPhoto} />
        </div>
        <input ref={fileRef} type="file" name="image" accept="image/*" className="hidden" tabIndex={-1} aria-hidden />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className={l}>नाव (मराठी)</span><input name="nameMr" defaultValue={p?.nameMr} required className={inp} placeholder="उदा. अजवा खजूर" /></label>
          <label className="block"><span className={l}>Name (English)</span><input name="nameEn" defaultValue={p?.nameEn} required className={inp} placeholder="e.g. Ajwa Dates" /></label>
          <label className="block"><span className={l}>देश / प्रकार (ऐच्छिक)</span><input name="origin" defaultValue={p?.origin ?? ""} className={inp} placeholder="उदा. सौदी अरेबिया" /></label>
          <label className="block"><span className={l}>पॅक / वजन</span><input name="unit" defaultValue={p?.unit ?? "500 ग्रॅम"} required list="k-units" className={inp} /></label>
          <datalist id="k-units"><option value="250 ग्रॅम" /><option value="500 ग्रॅम" /><option value="1 kg" /><option value="1 kg बॉक्स" /><option value="5 kg" /></datalist>
          <label className="block"><span className={l}>विक्री भाव (₹)</span><input name="price" type="number" min="0" step="0.01" defaultValue={p?.price ?? ""} required className={inp + " text-lg font-extrabold"} /></label>
          <label className="block"><span className={l}>MRP (₹, ऐच्छिक — सूट दिसेल)</span><input name="mrp" type="number" min="0" step="0.01" defaultValue={p?.mrp ?? ""} className={inp} /></label>
          <label className="block"><span className={l}>स्टॉक (नग, ऐच्छिक)</span><input name="stock" type="number" min="0" step="1" defaultValue={p?.stock ?? ""} className={inp} placeholder="रिकामे = मोजत नाही" /></label>
          <label className="block sm:col-span-2"><span className={l}>थोडक्यात माहिती (ऐच्छिक)</span><input name="description" defaultValue={p?.description ?? ""} maxLength={300} className={inp} placeholder="उदा. मऊ, गोड, मोठ्या आकाराचे" /></label>
        </div>
        {st.error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{st.error}</p>}
        <button disabled={pending} className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#3B2414] text-lg font-extrabold text-white hover:bg-[#B7791F] disabled:opacity-60">{pending && <Loader2 className="size-5 animate-spin" />} {p ? "सेव्ह करा" : "खजूर जोडा"}</button>
      </form>
    </div>
  );
}

export function KhajurProducts({ products }: { products: KProductRow[] }) {
  const [edit, setEdit] = useState<KProductRow | null | "new">(null);
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">खजूर प्रकार ({products.length})</h2>
        <button onClick={() => setEdit("new")} className="flex h-12 items-center gap-2 rounded-xl bg-[#3B2414] px-5 font-extrabold text-white hover:bg-[#B7791F]"><Plus className="size-5" /> नवीन खजूर</button>
      </div>
      {products.length === 0 ? <p className="rounded-2xl bg-white p-12 text-center text-[#7A8794] ring-1 ring-[#172B3A]/8">अजून खजूर जोडलेले नाहीत. «नवीन खजूर» दाबा.</p> : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id} className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8 ${p.active ? "" : "opacity-55"}`}>
              <div className="relative aspect-square bg-gradient-to-br from-[#F6EAD7] to-[#EBD5B3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.image ? <img src={p.image} alt={p.nameMr} className="size-full object-cover" /> : <span className="grid size-full place-items-center text-5xl">🌴</span>}
                {!p.active && <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">वेबसाइटवर लपवलेला</span>}
              </div>
              <div className="flex flex-1 flex-col p-3">
                <p className="font-extrabold leading-tight">{p.nameMr}</p>
                <p className="text-xs text-[#7A8794]">{p.nameEn} · {p.unit}{p.origin ? ` · ${p.origin}` : ""}</p>
                <p className="mt-1.5 text-lg font-extrabold tabular-nums">{inr(p.price)}{p.mrp && p.mrp > p.price && <span className="ml-1.5 text-sm font-semibold text-[#7A8794] line-through">{inr(p.mrp)}</span>}</p>
                <p className={`text-xs font-bold ${p.stock === null ? "text-[#7A8794]" : p.stock <= 0 ? "text-red-600" : p.stock <= 10 ? "text-amber-700" : "text-emerald-700"}`}>{p.stock === null ? "स्टॉक मोजत नाही" : p.stock <= 0 ? "संपले" : `स्टॉक: ${p.stock}`}</p>
                <div className="mt-auto flex gap-2 pt-3">
                  <button onClick={() => setEdit(p)} className="flex !min-h-0 h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#3B2414]/8 text-sm font-bold hover:bg-[#3B2414]/15"><Pencil className="size-3.5" /> बदला</button>
                  <button onClick={() => start(async () => { await toggleKhajurProductAction(p.id); router.refresh(); })} className="!min-h-0 h-9 rounded-lg px-3 text-xs font-bold ring-1 ring-[#172B3A]/12 hover:bg-[#172B3A]/5">{p.active ? "लपवा" : "दाखवा"}</button>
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

export function KhajurSettingsForm({ s }: { s: { whatsapp: string; deliveryCharge: number; freeAbove: number | null; deliveryNote: string; isOpen: boolean } }) {
  const [st, action, pending] = useActionState<KState, FormData>(saveKhajurSettingsAction, {});
  const inp = "h-11 w-full rounded-xl border border-[#172B3A]/12 bg-white px-3 outline-none focus:border-[#B7791F]";
  const l = "mb-1 block text-xs font-semibold text-[#7A8794]";
  return (
    <form action={action} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8 sm:grid-cols-2 lg:grid-cols-5">
      <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#FBF6EE] px-3 lg:col-span-1"><input type="checkbox" name="isOpen" defaultChecked={s.isOpen} className="size-5 accent-[#B7791F]" /><span className="text-sm font-extrabold">ऑनलाइन ऑर्डर चालू</span></label>
      <label className="block"><span className={l}>ऑर्डर येणारा WhatsApp</span><input name="whatsapp" defaultValue={s.whatsapp} className={inp} /></label>
      <label className="block"><span className={l}>डिलिव्हरी चार्ज (₹)</span><input name="deliveryCharge" type="number" min="0" defaultValue={s.deliveryCharge} className={inp} /></label>
      <label className="block"><span className={l}>इतक्या वर मोफत डिलिव्हरी (₹)</span><input name="freeAbove" type="number" min="0" defaultValue={s.freeAbove ?? ""} placeholder="उदा. 999" className={inp} /></label>
      <label className="block"><span className={l}>डिलिव्हरी माहिती</span><input name="deliveryNote" defaultValue={s.deliveryNote} maxLength={200} placeholder="उदा. कराड शहरात 24 तासांत" className={inp} /></label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-5">
        <button disabled={pending} className="h-11 rounded-xl bg-[#3B2414] px-6 text-sm font-extrabold text-white hover:bg-[#B7791F]">{pending && <Loader2 className="mr-1 inline size-4 animate-spin" />}सेटिंग्ज सेव्ह करा</button>
        <ToastOn st={st} />{st.ok && <span className="text-sm font-bold text-emerald-700">{st.ok}</span>}{st.error && <span className="text-sm font-bold text-red-600">{st.error}</span>}
      </div>
    </form>
  );
}
