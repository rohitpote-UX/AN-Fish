"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, CopyCheck, Fish, Loader2, Plus, Search, X } from "lucide-react";
import { addFishToStockAction, saveStockAction, type NewFishState, type SaveState } from "./stock-actions";
import { FishPhoto, PhotoPicker } from "./fish/FishPhoto";

export type StockRow = {
  fishId: number;
  nameMr: string;
  nameEn: string;
  price: number;
  opening: number;
  added: number;
  transfer: number; // net kg moved to (+) / from (−) other branches today
  closing: number | null;
  wastage: number;
  billed: number; // kg billed at the counter today (cancelled bills excluded)
  soldOut: boolean;
  category?: string | null;
  prevLeft?: number | null; // what was left on the previous stock day
  image?: string | null;
};
type Vals = { price: string; opening: string; added: string; closing: string; soldOut: boolean };
type Filter = "all" | "stock" | "low" | "out" | "empty";

const num = (v: string) => (v === "" ? 0 : Number(v));
const fromRow = (r: StockRow): Vals => ({ price: r.price ? String(r.price) : "", opening: r.opening ? String(r.opening) : "", added: r.added ? String(r.added) : "", closing: r.closing === null ? "" : String(r.closing), soldOut: r.soldOut });
const same = (a: Vals, b: Vals) => num(a.price) === num(b.price) && num(a.opening) === num(b.opening) && num(a.added) === num(b.added) && a.closing === b.closing && a.soldOut === b.soldOut;
const kg = (n: number) => `${n.toFixed(2)} kg`;

function calc(r: StockRow, v: Vals, usesBills: boolean, lowKg: number) {
  const supply = num(v.opening) + num(v.added) + r.transfer;
  const left = supply - r.wastage - r.billed;
  const over = v.closing !== "" && num(v.closing) > supply - r.wastage + 1e-9;
  const sold = usesBills ? r.billed : v.closing === "" || over ? null : Math.max(0, supply - r.wastage - num(v.closing));
  const variance = usesBills && v.closing !== "" && !over ? left - num(v.closing) : null;
  const out = v.soldOut || (v.closing !== "" && num(v.closing) === 0) || (supply > 0 && left <= 1e-9);
  const status: Exclude<Filter, "all"> = supply <= 0 || num(v.price) <= 0 ? (supply > 0 && out ? "out" : "empty") : out ? "out" : left < lowKg ? "low" : "stock";
  return { supply, left, over, sold, variance, out, status };
}

function Row({ r, v, set, usesBills, lowKg, prevLabel, flash, hidden }: { r: StockRow; v: Vals; set: (p: Partial<Vals>) => void; usesBills: boolean; lowKg: number; prevLabel: string | null; flash: boolean; hidden: boolean }) {
  const c = calc(r, v, usesBills, lowKg);
  const leftCls = c.supply <= 0 ? "bg-[#071C2C]/5 text-[#071C2C]/40" : c.left <= 1e-9 ? "bg-red-100 text-red-700" : c.left < lowKg ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800";
  const inp = "h-11 w-full rounded-lg border border-[#071C2C]/15 bg-white px-2.5 text-base tabular-nums outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20";
  const lbl = "text-[11px] font-semibold text-[#071C2C]/55 md:hidden";
  return (
    <tr id={`fish-${r.fishId}`} className={`border-t border-[#071C2C]/8 align-middle transition-colors duration-700 max-md:block max-md:py-3 ${flash ? "bg-[#16A36A]/12" : ""} ${hidden ? "!hidden" : ""}`}>
      <td className="px-3 py-2 max-md:block">
        <input type="hidden" name="fishId" value={r.fishId} />
        <div className="flex items-center gap-2.5">
          <FishPhoto fishId={r.fishId} name={r.nameMr} image={r.image ?? null} size={44} />
          <div className="min-w-0"><p className="font-bold leading-tight">{r.nameMr}</p><p className="text-xs text-[#071C2C]/55">{r.nameEn}</p></div>
        </div>
      </td>
      <td className="px-2 py-2 max-md:inline-block max-md:w-1/2">
        <label className={lbl}>भाव ₹/किलो</label>
        <input name={`price_${r.fishId}`} type="number" step="0.01" min="0" value={v.price} onChange={(e) => set({ price: e.target.value })} placeholder="₹" className={inp} />
      </td>
      <td className="px-2 py-2 max-md:inline-block max-md:w-1/2">
        <label className={lbl}>सुरुवातीचा स्टॉक (kg)</label>
        <input name={`opening_${r.fishId}`} type="number" step="0.01" min="0" value={v.opening} onChange={(e) => set({ opening: e.target.value })} className={inp} />
        {r.prevLeft !== null && r.prevLeft !== undefined && r.prevLeft > 0 && num(v.opening) !== r.prevLeft && (
          <button type="button" onClick={() => set({ opening: String(r.prevLeft) })} className="mt-0.5 !min-h-0 text-[11px] font-bold text-[#0D9488] hover:underline">{prevLabel ?? "काल"}: {r.prevLeft} kg ↩</button>
        )}
      </td>
      <td className="px-2 py-2 max-md:inline-block max-md:w-1/2">
        <label className={lbl}>नवीन आवक (kg)</label>
        <input name={`added_${r.fishId}`} type="number" step="0.01" min="0" value={v.added} onChange={(e) => set({ added: e.target.value })} className={inp} />
        {Math.abs(r.transfer) > 0.004 && <p className={`mt-0.5 text-[11px] font-bold ${r.transfer > 0 ? "text-[#0D9488]" : "text-red-600"}`}>{r.transfer > 0 ? `+ ${r.transfer.toFixed(2)} kg दुसऱ्या शाखेतून आले` : `− ${(-r.transfer).toFixed(2)} kg दुसऱ्या शाखेला पाठवले`}</p>}
      </td>
      <td className="px-2 py-2 text-center text-sm font-bold tabular-nums max-md:inline-block max-md:w-1/2">
        <span className={lbl}>वाया गेले: </span>
        {r.wastage > 0 ? <span className="text-red-600">− {r.wastage.toFixed(2)} kg</span> : <span className="text-[#071C2C]/35">—</span>}
      </td>
      <td className="px-2 py-2 text-center text-sm font-bold tabular-nums max-md:inline-block max-md:w-1/2">
        <span className={lbl}>काउंटर विक्री: </span>
        {c.over ? <span className="text-red-600">जास्त!</span> : c.sold === null || (usesBills && r.billed === 0) ? <span className="text-[#071C2C]/35">—</span> : <span className="text-[#E9A23B]">− {c.sold.toFixed(2)} kg</span>}
      </td>
      <td className="px-2 py-2 text-center max-md:inline-block max-md:w-1/2">
        <span className={lbl}>शिल्लक (उपलब्ध): </span>
        <span className={`inline-block rounded-lg px-3 py-1.5 text-base font-extrabold tabular-nums ${leftCls}`}>{c.supply <= 0 ? "—" : c.left <= 1e-9 ? "संपले" : kg(c.left)}</span>
      </td>
      <td className="px-2 py-2 max-md:inline-block max-md:w-1/2">
        <label className={lbl}>क्लोजिंग स्टॉक (मोजणी, kg)</label>
        <input name={`closing_${r.fishId}`} type="number" step="0.01" min="0" value={v.closing} onChange={(e) => set({ closing: e.target.value })} placeholder="संध्याकाळी" className={inp} />
        {c.variance !== null && Math.abs(c.variance) > 0.005 && (
          <p className={`mt-0.5 text-[11px] font-bold ${c.variance > 0 ? "text-red-600" : "text-amber-700"}`}>तफावत {c.variance > 0 ? "−" : "+"}{Math.abs(c.variance).toFixed(2)} kg</p>
        )}
      </td>
      <td className="px-3 py-2 max-md:block">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
          <input type="checkbox" name={`soldOut_${r.fishId}`} checked={v.soldOut} onChange={(e) => set({ soldOut: e.target.checked })} className="size-5 accent-[#0D9488]" />
          <span className={c.out ? "text-red-600" : "text-[#0D9488]"}>{c.out ? "संपले" : "उपलब्ध"}</span>
        </label>
      </td>
    </tr>
  );
}

/* ------------------------------------------------------------------ add a new fish */
function NewFishDialog({ branchId, categories, onClose, onAdded }: { branchId: number; categories: { slug: string; name: string }[]; onClose: () => void; onAdded: (id: number) => void }) {
  const [cat, setCat] = useState(categories[0]?.slug ?? "sea");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  // put the compressed photo into the form's file input, so it is sent with the rest of the form
  const setPhoto = (f: File | null) => { if (!fileRef.current) return; const dt = new DataTransfer(); if (f) dt.items.add(f); fileRef.current.files = dt.files; };
  const [st, action, pending] = useActionState<NewFishState, FormData>(async (p, f) => { const r = await addFishToStockAction(branchId, p, f); if (r.ok && r.fishId) onAdded(r.fishId); return r; }, {});
  const inp = "h-12 w-full rounded-xl border border-[#172B3A]/12 bg-white px-3.5 text-base outline-none focus:border-[#0EA5A0] focus:ring-4 focus:ring-[#0EA5A0]/15";
  const l = "mb-1.5 block text-xs font-bold text-[#7A8794]";
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-3" onClick={onClose}>
      <form action={action} className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-[26px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#172B3A]/8 pb-4">
          <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-2xl bg-[#0EA5A0]/12 text-[#0B7F7B]"><Fish className="size-6" /></span><div><h2 className="text-xl font-extrabold">नवीन मासा जोडा</h2><p className="text-xs text-[#7A8794]">यादीत नसलेला मासा — लगेच आजच्या स्टॉकमध्ये</p></div></div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full bg-[#F3F1EC] hover:bg-[#E8E4DC]"><X className="size-5" /></button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className={l}>माशाचे नाव (मराठी)</span><input name="nameMr" required autoFocus className={inp} placeholder="उदा. हलवा" /></label>
          <label className="block"><span className={l}>Name (English)</span><input name="nameEn" required className={inp} placeholder="e.g. Black Pomfret" /></label>
        </div>
        <div className="mt-4"><PhotoPicker onChange={setPhoto} /></div>
        <input ref={fileRef} type="file" name="image" accept="image/*" className="hidden" tabIndex={-1} aria-hidden />
        <input type="hidden" name="category" value={cat} />
        <p className={`${l} mt-4`}>प्रकार</p>
        <div className="grid grid-cols-3 gap-2">
          {categories.map((c) => (
            <button key={c.slug} type="button" onClick={() => setCat(c.slug)} className={`!min-h-0 h-12 rounded-xl px-2 text-sm font-extrabold ring-1 ${cat === c.slug ? "bg-[#0EA5A0]/10 text-[#0B7F7B] ring-2 ring-[#0B7F7B]" : "bg-white text-[#172B3A]/70 ring-[#172B3A]/12 hover:ring-[#0EA5A0]"}`}>{c.name}</button>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block"><span className={l}>आजचा भाव (₹/kg)</span><input name="price" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={inp + " text-xl font-extrabold"} placeholder="₹" /></label>
          <label className="block"><span className={l}>आज आलेला माल (kg)</span><input name="kg" type="number" min="0" step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} className={inp + " text-xl font-extrabold"} placeholder="kg" /></label>
        </div>
        {num(price) > 0 && num(qty) > 0 && <p className="mt-3 rounded-xl bg-[#F5F7FA] px-3 py-2 text-sm font-semibold text-[#172B3A]/75">स्टॉकची किंमत: <b>₹{Math.round(num(price) * num(qty)).toLocaleString("en-IN")}</b></p>}
        <p className="mt-3 text-xs text-[#7A8794]">हा मासा सर्व शाखांच्या यादीत येतो; प्रत्येक शाखा आपला भाव व स्टॉक स्वतः भरते. फोटो नंतर «उत्पादने» मधून जोडता येतो.</p>
        {st.error && <p role="alert" className="mt-3 rounded-xl bg-[#DC5252]/10 px-3 py-2 text-sm font-bold text-[#DC5252]">{st.error}</p>}
        <button disabled={pending} className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#16A36A] text-lg font-extrabold text-white shadow-lg shadow-[#16A36A]/25 hover:brightness-110 disabled:opacity-60">
          {pending ? <Loader2 className="size-5 animate-spin" /> : <Plus className="size-5" />} मासा जोडा
        </button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ the sheet */
export function StockEditor({ branchId, rows, day, usesBills = false, prevDay = null, categories = [], lowKg = 3 }: {
  branchId: number; rows: StockRow[]; day: string; usesBills?: boolean; prevDay?: string | null; categories?: { slug: string; name: string }[]; lowKg?: number;
}) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveStockAction.bind(null, branchId), {});
  const [edits, setEdits] = useState<Record<number, Vals>>({});
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const [flash, setFlash] = useState<number | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const val = (r: StockRow) => edits[r.fishId] ?? fromRow(r);
  const set = (id: number, base: Vals) => (p: Partial<Vals>) => setEdits((e) => ({ ...e, [id]: { ...(e[id] ?? base), ...p } }));
  const dirty = rows.some((r) => edits[r.fishId] && !same(edits[r.fishId], fromRow(r)));
  const prevLabel = prevDay ? (prevDay === new Date(new Date(`${day}T00:00:00Z`).getTime() - 864e5).toISOString().slice(0, 10) ? "काल" : prevDay.split("-").reverse().slice(0, 2).join("/")) : null;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const info = useMemo(() => rows.map((r) => ({ r, c: calc(r, edits[r.fishId] ?? fromRow(r), usesBills, lowKg) })), [rows, edits, usesBills, lowKg]);
  const count = (f: Filter) => (f === "all" ? info.length : info.filter((x) => x.c.status === f).length);
  const totalLeft = info.reduce((a, x) => a + (x.c.supply > 0 ? Math.max(0, x.c.left) : 0), 0);
  const stockValue = info.reduce((a, x) => a + (x.c.supply > 0 ? Math.max(0, x.c.left) * num(val(x.r).price) : 0), 0);
  const visible = (r: StockRow, status: Filter) => {
    const t = q.trim().toLowerCase();
    return (filter === "all" || status === filter) && (!t || r.nameMr.includes(q.trim()) || r.nameEn.toLowerCase().includes(t));
  };

  // Fill today's opening from what was left on the previous stock day — only where opening is still empty.
  const copyPrev = () => {
    let n = 0;
    const next = { ...edits };
    for (const r of rows) {
      const v = next[r.fishId] ?? fromRow(r);
      if (r.prevLeft && r.prevLeft > 0 && num(v.opening) === 0) { next[r.fishId] = { ...v, opening: String(r.prevLeft) }; n++; }
    }
    setEdits(next); setCopied(n);
  };
  const canCopy = rows.some((r) => r.prevLeft && r.prevLeft > 0 && num(val(r).opening) === 0);

  const chip = (f: Filter, label: string, dot?: string) => (
    <button type="button" onClick={() => setFilter(f)} className={`flex !min-h-0 h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold ${filter === f ? "bg-[#071C2C] text-white" : "bg-[#071C2C]/5 text-[#071C2C]/70 hover:bg-[#071C2C]/10"}`}>
      {dot && <span className={`size-2 rounded-full ${dot}`} />}{label}<span className={`rounded-full px-1.5 text-xs ${filter === f ? "bg-white/20" : "bg-white"}`}>{count(f)}</span>
    </button>
  );

  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#071C2C]/10">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#071C2C]/8 px-4 py-4">
        <div>
          <h2 className="text-lg font-extrabold">आजचा स्टॉक आणि भाव</h2>
          <p className="text-xs text-[#071C2C]/55">तारीख: {day.split("-").reverse().join("/")} · शिल्लक = सुरुवात + नवीन आवक ± हस्तांतरण − वाया गेले − काउंटर विक्री</p>
          <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-[#071C2C]/70">
            <span>उपलब्ध: <b className="tabular-nums text-[#071C2C]">{kg(totalLeft)}</b></span>
            <span>स्टॉकची किंमत: <b className="tabular-nums text-[#071C2C]">₹{Math.round(stockValue).toLocaleString("en-IN")}</b></span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {prevDay && (
            <button type="button" onClick={copyPrev} disabled={!canCopy} title="जिथे सुरुवात रिकामी आहे तिथे मागील दिवसाची शिल्लक भरा"
              className="flex !min-h-0 h-11 items-center gap-2 rounded-xl px-4 text-sm font-extrabold text-[#0B7F7B] ring-1 ring-[#0EA5A0]/40 hover:bg-[#0EA5A0]/8 disabled:opacity-40">
              <CopyCheck className="size-4" /> {prevLabel === "काल" ? "कालची" : `${prevLabel} ची`} शिल्लक → आजची सुरुवात
            </button>
          )}
          <button type="button" onClick={() => setAdding(true)} className="flex !min-h-0 h-11 items-center gap-2 rounded-xl bg-[#16A36A] px-4 text-sm font-extrabold text-white shadow-md shadow-[#16A36A]/20 hover:brightness-110">
            <Plus className="size-4" /> नवीन मासा
          </button>
        </div>
      </div>

      {/* search + filters */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#071C2C]/8 bg-[#FAFBFB] px-4 py-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#071C2C]/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} placeholder="मासा शोधा…" className="h-10 w-full rounded-xl border border-[#071C2C]/12 bg-white pl-9 pr-8 text-sm outline-none focus:border-[#0D9488]" />
          {q && <button type="button" onClick={() => setQ("")} aria-label="Clear" className="absolute right-2 top-1/2 grid size-6 !min-h-0 -translate-y-1/2 place-items-center rounded-full text-[#071C2C]/50 hover:bg-[#071C2C]/8"><X className="size-3.5" /></button>}
        </div>
        {chip("all", "सर्व")}
        {chip("stock", "स्टॉक आहे", "bg-emerald-500")}
        {chip("low", "कमी", "bg-amber-400")}
        {chip("out", "संपले", "bg-red-500")}
        {chip("empty", "भरलेले नाही", "bg-[#071C2C]/25")}
      </div>
      {copied !== null && (
        <p className="flex items-center justify-between gap-2 border-b border-[#16A36A]/20 bg-[#16A36A]/8 px-4 py-2 text-sm font-bold text-[#16A36A]">
          {copied > 0 ? `${copied} माशांची सुरुवात मागील शिल्लकीतून भरली. तपासा आणि «सेव्ह करा» दाबा.` : "भरण्यासारखे काही नाही — सगळ्यांची सुरुवात आधीच भरलेली आहे."}
          <button type="button" onClick={() => setCopied(null)} aria-label="Close" className="grid size-7 !min-h-0 place-items-center rounded-full hover:bg-[#16A36A]/15"><X className="size-4" /></button>
        </p>
      )}

      <form ref={formRef} action={action}>
        <table className="w-full text-left">
          <thead className="max-md:hidden">
            <tr className="bg-[#F4F7F5] text-xs font-bold text-[#071C2C]/60">
              <th className="px-3 py-2.5">मासा</th>
              <th className="px-2 py-2.5">भाव ₹/kg</th>
              <th className="px-2 py-2.5">सुरुवात (kg)</th>
              <th className="px-2 py-2.5">नवीन आवक (kg)</th>
              <th className="px-2 py-2.5 text-center">वाया गेले (−)</th>
              <th className="px-2 py-2.5 text-center">काउंटर विक्री (−)</th>
              <th className="px-2 py-2.5 text-center">शिल्लक (उपलब्ध)</th>
              <th className="px-2 py-2.5">क्लोजिंग (मोजणी)</th>
              <th className="px-3 py-2.5">स्थिती</th>
            </tr>
          </thead>
          {/* rows that don't match the search / filter are only hidden, so every fish is still saved */}
          <tbody>
            {info.map(({ r, c }) => (
              <Row key={r.fishId} r={r} v={val(r)} set={set(r.fishId, val(r))} usesBills={usesBills} lowKg={lowKg} prevLabel={prevLabel} flash={flash === r.fishId} hidden={!visible(r, c.status)} />
            ))}
          </tbody>
        </table>
        {info.every(({ r, c }) => !visible(r, c.status)) && <p className="p-8 text-center text-[#071C2C]/50">या शोधात मासा नाही. <button type="button" onClick={() => setAdding(true)} className="!min-h-0 font-bold text-[#0D9488] underline">नवीन मासा जोडा</button></p>}
        <div className={`sticky bottom-0 flex flex-wrap items-center gap-3 border-t px-4 py-3 backdrop-blur ${dirty ? "border-amber-300 bg-amber-50/95" : "border-[#071C2C]/10 bg-white/95"}`}>
          <button disabled={pending} className="flex h-12 items-center gap-2 rounded-xl bg-[#071C2C] px-7 text-base font-bold text-white hover:bg-[#0D9488] disabled:opacity-70">
            {pending && <Loader2 className="size-5 animate-spin" />} सेव्ह करा
          </button>
          {dirty && !pending && <span className="text-sm font-bold text-amber-800">● बदल अजून सेव्ह केलेले नाहीत</span>}
          {!dirty && state.ok && <span className="flex items-center gap-1.5 text-sm font-bold text-[#0D9488]"><CheckCircle2 className="size-5" /> सेव्ह झाले ({state.at})</span>}
          {state.error && <span role="alert" className="text-sm font-bold text-red-600">{state.error}</span>}
        </div>
      </form>

      {adding && (
        <NewFishDialog branchId={branchId} categories={categories.length ? categories : [{ slug: "sea", name: "सागरी मासे" }, { slug: "river", name: "नदीतील मासे" }, { slug: "shellfish", name: "कोळंबी / खेकडा" }]}
          onClose={() => setAdding(false)}
          onAdded={(id) => {
            setAdding(false); setQ(""); setFilter("all"); setFlash(id);
            setTimeout(() => document.getElementById(`fish-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 400);
            setTimeout(() => setFlash(null), 3500);
          }} />
      )}
    </section>
  );
}
