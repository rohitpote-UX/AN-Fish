"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Columns3, CopyCheck, Fish, Loader2, Plus, Search, X } from "lucide-react";
import { addFishToStockAction, saveStockAction, type NewFishState, type SaveState } from "./stock-actions";
import { PhotoPicker } from "./fish/FishPhoto";
import { Card, HiddenFields, STATUS, TableRow, calc, fromRow, kg, num, same, useStoredFlag, writeFlag, type Filter, type StockRow, type Vals } from "./stock-editor/parts";
import { STOCK_FIELDS, type StockField } from "./stock-editor/merge";
import { toast } from "@/components/admin/toast";
import { STALE_PAGE } from "@/lib/stalePage";

export type { StockRow } from "./stock-editor/parts";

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
  const l = "mb-1.5 block text-xs font-semibold text-[#7A8794]";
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
/** Only the fields the user touched (`v`), each with the server value it replaced (`seen`). Untouched fields stay live. */
type Edit = { v: Partial<Vals>; seen: Partial<Vals> };
type Edits = Record<number, Edit>;

function addEdit(e: Edit | undefined, r: StockRow, p: Partial<Vals>): Edit {
  const now = fromRow(r);
  const seen = Object.fromEntries((Object.keys(p) as StockField[]).map((k) => [k, now[k]])) as Partial<Vals>;
  return { v: { ...e?.v, ...p }, seen: { ...seen, ...e?.seen } }; // the first value seen wins
}
/** Forget the touched fields for which `drop` is true. */
function dropEdits(edits: Edits, drop: (id: number, k: StockField, v: string | boolean) => boolean): Edits {
  const next: Edits = {};
  for (const [key, e] of Object.entries(edits)) {
    const id = Number(key);
    const keep = STOCK_FIELDS.filter((k) => e.v[k] !== undefined && !drop(id, k, e.v[k]!));
    const only = (x: Partial<Vals>) => Object.fromEntries(keep.map((k) => [k, x[k]])) as Partial<Vals>;
    if (keep.length) next[id] = { v: only(e.v), seen: only(e.seen) };
  }
  return next;
}

export function StockEditor({ branchId, rows, day, usesBills = false, prevDay = null, categories = [], lowKg = 3 }: {
  branchId: number; rows: StockRow[]; day: string; usesBills?: boolean; prevDay?: string | null; categories?: { slug: string; name: string }[]; lowKg?: number;
}) {
  const router = useRouter();
  // Set after a successful save today on this device: from then on an empty opening is treated as a deliberate 0.
  const savedKey = `an-stock-saved:${branchId}:${day}`;
  const [savedToday] = useStoredFlag(savedKey);
  const [showAll, setShowAll] = useStoredFlag("an-stock-all-columns");
  const [edits, setEdits] = useState<Edits>({});
  // After a save the edits stay on screen until the refreshed rows arrive, then they are forgotten —
  // otherwise they would hide (and the next save would undo) purchases added later. Anything typed meanwhile is kept.
  const [saved, setSaved] = useState<{ rows: StockRow[]; form: FormData } | null>(null);
  const [state, action, pending] = useActionState<SaveState, FormData>(async (p, f) => {
    const res = await saveStockAction(branchId, p, f);
    if (res.error === STALE_PAGE) toast(res.error, "error"); // this sheet is replaced by today's, so tell them outside it
    if (res.ok) { setSaved({ rows, form: f }); writeFlag(savedKey, true); }
    // someone else changed these fields too: show their number instead of ours
    const clash = res.conflicts;
    if (clash) setEdits((e) => dropEdits(e, (id, k) => clash.some((c) => c.fishId === id && c.field === k)));
    return res;
  }, {});
  if (saved && saved.rows !== rows) {
    setSaved(null);
    setEdits(dropEdits(edits, (id, k, v) => (k === "soldOut" ? (saved.form.get(`soldOut_${id}`) === "on") === v : saved.form.get(`${k}_${id}`) === v)));
  }
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const [flash, setFlash] = useState<number | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Fish whose opening today is still empty/unsaved while the previous stock day left something:
  // their opening is pre-filled (client-side only) with that balance. It is saved only when the manager presses «सेव्ह करा».
  const autoIds = useMemo(() => new Set(savedToday ? [] : rows.filter((r) => (r.prevLeft ?? 0) > 0 && r.opening === 0 && r.closing === null && !r.soldOut).map((r) => r.fishId)), [rows, savedToday]);
  const base = (r: StockRow): Vals => (autoIds.has(r.fishId) ? { ...fromRow(r), opening: String(r.prevLeft) } : fromRow(r));
  const val = (r: StockRow): Vals => ({ ...base(r), ...edits[r.fishId]?.v });
  const set = (r: StockRow) => (p: Partial<Vals>) => setEdits((e) => ({ ...e, [r.fishId]: addEdit(e[r.fishId], r, p) }));
  const dirty = rows.some((r) => edits[r.fishId] && !same(val(r), base(r)));
  const pendingAuto = rows.filter((r) => autoIds.has(r.fishId) && num(val(r).opening) === r.prevLeft).length;
  const prevLabel = prevDay ? (prevDay === new Date(new Date(`${day}T00:00:00Z`).getTime() - 864e5).toISOString().slice(0, 10) ? "काल" : prevDay.split("-").reverse().slice(0, 2).join("/")) : null;
  const prevWord = prevLabel === "काल" ? "कालची" : `${prevLabel} ची`;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Left open past midnight: load the new day's sheet by itself (unless something is typed — then the save explains it).
  useEffect(() => {
    if (dirty) return;
    const check = () => { if (new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) !== day) router.refresh(); };
    const id = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", check); };
  }, [day, dirty, router]);

  const info = rows.map((r) => { const v = val(r); return { r, v, c: calc(r, v, usesBills, lowKg) }; });
  const count = (f: Filter) => (f === "all" ? info.length : info.filter((x) => x.c.status === f).length);
  const totalLeft = info.reduce((a, x) => a + (x.c.supply > 0 ? Math.max(0, x.c.left) : 0), 0);
  const stockValue = info.reduce((a, x) => a + (x.c.supply > 0 ? Math.max(0, x.c.left) * num(x.v.price) : 0), 0);
  const visible = (r: StockRow, status: Filter) => {
    const t = q.trim().toLowerCase();
    return (filter === "all" || status === filter) && (!t || r.nameMr.includes(q.trim()) || r.nameEn.toLowerCase().includes(t));
  };
  const shown = info.filter(({ r, c }) => visible(r, c.status));

  // Fill today's opening from what was left on the previous stock day — only where opening is still empty.
  const copyPrev = () => {
    let n = 0;
    const next = { ...edits };
    for (const r of rows) {
      if (r.prevLeft && r.prevLeft > 0 && num(val(r).opening) === 0) { next[r.fishId] = addEdit(next[r.fishId], r, { opening: String(r.prevLeft) }); n++; }
    }
    setEdits(next); setCopied(n);
  };
  // On submit, pin the pre-filled openings into `edits`, so they stay on screen when the "saved today" flag flips
  // (which switches pre-filling off) before the refreshed rows arrive from the server.
  const pinAuto = () => setEdits((e) => {
    const next = { ...e };
    for (const r of rows) if (autoIds.has(r.fishId) && next[r.fishId]?.v.opening === undefined) next[r.fishId] = addEdit(next[r.fishId], r, { opening: String(r.prevLeft) });
    return next;
  });
  const canCopy = rows.some((r) => r.prevLeft && r.prevLeft > 0 && num(val(r).opening) === 0);

  const chip = (f: Filter, label: string, dot?: string) => (
    <button type="button" onClick={() => setFilter(f)} className={`flex !min-h-0 h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${filter === f ? "bg-[#071D2B] text-white" : "bg-[#172B3A]/5 text-[#172B3A]/75 hover:bg-[#172B3A]/10"}`}>
      {dot && <span className={`size-2 rounded-full ${dot}`} />}{label}<span className={`rounded-full px-1.5 text-xs font-extrabold tabular-nums ${filter === f ? "bg-white/20" : "bg-white"}`}>{count(f)}</span>
    </button>
  );

  const rowProps = (x: (typeof info)[number]) => ({
    r: x.r, v: x.v, c: x.c, set: set(x.r), usesBills, lowKg, prevLabel,
    auto: autoIds.has(x.r.fishId), flash: flash === x.r.fishId, showAll,
    open: !!open[x.r.fishId], toggle: () => setOpen((o) => ({ ...o, [x.r.fishId]: !o[x.r.fishId] })),
  });

  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#172B3A]/8 px-4 py-4">
        <div>
          <h2 className="text-lg font-bold text-[#172B3A]">आजचा स्टॉक आणि भाव</h2>
          <p className="text-xs text-[#7A8794]">तारीख: {day.split("-").reverse().join("/")} · शिल्लक = सुरुवात + नवीन आवक ± हस्तांतरण − वाया गेले − काउंटर विक्री</p>
          <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-[#7A8794]">
            <span>उपलब्ध: <b className="font-extrabold tabular-nums text-[#172B3A]">{kg(totalLeft)}</b></span>
            <span>स्टॉकची किंमत: <b className="font-extrabold tabular-nums text-[#172B3A]">₹{Math.round(stockValue).toLocaleString("en-IN")}</b></span>
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {prevDay && (
            <button type="button" onClick={copyPrev} disabled={!canCopy} title="जिथे सुरुवात रिकामी आहे तिथे मागील दिवसाची शिल्लक भरा"
              className={`flex !min-h-0 h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-40 ${canCopy ? "bg-[#0EA5A0] text-white shadow-md shadow-[#0EA5A0]/20 hover:brightness-110" : "text-[#0B7F7B] ring-1 ring-[#0EA5A0]/40"}`}>
              <CopyCheck className="size-4" /> {prevWord} शिल्लक → आजची सुरुवात
            </button>
          )}
          <button type="button" onClick={() => setAdding(true)} className="flex !min-h-0 h-11 items-center gap-2 rounded-xl bg-[#16A36A] px-4 text-sm font-semibold text-white shadow-md shadow-[#16A36A]/20 hover:brightness-110">
            <Plus className="size-4" /> नवीन मासा
          </button>
        </div>
      </div>

      {/* search + filters */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#172B3A]/8 bg-[#FAFBFB] px-4 py-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7A8794]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} placeholder="मासा शोधा…" className="h-11 w-full rounded-xl border border-[#172B3A]/12 bg-white pl-9 pr-8 text-base outline-none focus:border-[#0EA5A0] sm:h-10 sm:text-sm" />
          {q && <button type="button" onClick={() => setQ("")} aria-label="Clear" className="absolute right-2 top-1/2 grid size-6 !min-h-0 -translate-y-1/2 place-items-center rounded-full text-[#7A8794] hover:bg-[#172B3A]/8"><X className="size-3.5" /></button>}
        </div>
        <div className="-mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0">
          {chip("all", "सर्व")}
          {chip("stock", STATUS.stock.label, STATUS.stock.dot)}
          {chip("low", STATUS.low.label, STATUS.low.dot)}
          {chip("out", STATUS.out.label, STATUS.out.dot)}
          {chip("empty", STATUS.empty.label, STATUS.empty.dot)}
        </div>
        <button type="button" onClick={() => setShowAll(!showAll)} aria-pressed={showAll}
          className={`ml-auto flex !min-h-0 h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ring-1 ${showAll ? "bg-[#0EA5A0]/10 text-[#0B7F7B] ring-[#0EA5A0]/40" : "bg-white text-[#172B3A]/75 ring-[#172B3A]/12 hover:ring-[#0EA5A0]"}`}>
          <Columns3 className="size-4" /> {showAll ? "कमी कॉलम दाखवा" : "सर्व कॉलम दाखवा"}
        </button>
      </div>
      {copied !== null && (
        <p className="flex items-center justify-between gap-2 border-b border-[#16A36A]/20 bg-[#16A36A]/8 px-4 py-2 text-sm font-semibold text-[#16A36A]">
          {copied > 0 ? `${copied} माशांची सुरुवात मागील शिल्लकीतून भरली. तपासा आणि «सेव्ह करा» दाबा.` : "भरण्यासारखे काही नाही — सगळ्यांची सुरुवात आधीच भरलेली आहे."}
          <button type="button" onClick={() => setCopied(null)} aria-label="Close" className="grid size-7 !min-h-0 place-items-center rounded-full hover:bg-[#16A36A]/15"><X className="size-4" /></button>
        </p>
      )}

      <form ref={formRef} action={action} onSubmit={pinAuto}>
        <input type="hidden" name="day" value={day} />
        {/* every fish is posted from these hidden fields, whatever the search / filter / layout shows */}
        {info.map(({ r, v }) => <HiddenFields key={r.fishId} r={r} v={v} seen={{ ...fromRow(r), ...edits[r.fishId]?.seen }} />)}

        {/* phone: cards */}
        <div className="grid grid-cols-1 gap-3 bg-[#F5F7FA] p-3 md:hidden [&>*]:min-w-0">
          {shown.map((x) => <Card key={x.r.fishId} {...rowProps(x)} />)}
        </div>

        {/* laptop: slim table */}
        <div className="overflow-x-auto max-md:hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#F5F7FA] text-xs font-semibold text-[#7A8794]">
                <th className="px-3 py-2.5">मासा</th>
                <th className="px-2 py-2.5">भाव ₹/kg</th>
                <th className="px-2 py-2.5">सुरुवात (kg)</th>
                <th className="px-2 py-2.5">नवीन आवक (kg)</th>
                {showAll && (
                  <>
                    <th className="px-2 py-2.5 text-center">वाया गेले (−)</th>
                    <th className="px-2 py-2.5 text-center">काउंटर विक्री (−)</th>
                    <th className="px-2 py-2.5">क्लोजिंग (मोजणी)</th>
                  </>
                )}
                <th className="px-2 py-2.5">शिल्लक / स्थिती</th>
                <th className="px-2 py-2.5 text-right">{showAll ? "विक्रीसाठी" : <span className="sr-only">अधिक</span>}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((x) => <TableRow key={x.r.fishId} {...rowProps(x)} />)}
            </tbody>
          </table>
        </div>

        {shown.length === 0 && <p className="p-8 text-center text-[#7A8794]">या शोधात मासा नाही. <button type="button" onClick={() => setAdding(true)} className="!min-h-0 font-semibold text-[#0B7F7B] underline">नवीन मासा जोडा</button></p>}
        <div className={`sticky bottom-0 flex flex-wrap items-center gap-3 border-t px-4 py-3 backdrop-blur ${dirty ? "border-amber-300 bg-amber-50/95" : pendingAuto > 0 ? "border-[#0EA5A0]/30 bg-[#E8F7F6]/95" : "border-[#172B3A]/10 bg-white/95"}`}>
          <button disabled={pending} className="flex h-12 items-center gap-2 rounded-xl bg-[#071D2B] px-7 text-base font-semibold text-white hover:bg-[#0EA5A0] disabled:opacity-70 max-sm:flex-1 max-sm:justify-center">
            {pending && <Loader2 className="size-5 animate-spin" />} सेव्ह करा
          </button>
          {dirty && !pending && <span className="text-sm font-semibold text-amber-800">● बदल अजून सेव्ह केलेले नाहीत</span>}
          {!dirty && !pending && pendingAuto > 0 && <span className="text-sm font-semibold text-[#0B7F7B]">{pendingAuto} माशांची सुरुवात {prevWord} शिल्लकीतून भरली — तपासा आणि «सेव्ह करा» दाबा</span>}
          {!dirty && pendingAuto === 0 && state.ok && <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0B7F7B]"><CheckCircle2 className="size-5" /> सेव्ह झाले ({state.at})</span>}
          {state.error && <span role="alert" className="text-sm font-semibold text-red-600">{state.error}</span>}
        </div>
      </form>

      {adding && (
        <NewFishDialog branchId={branchId} categories={categories.length ? categories : [{ slug: "sea", name: "सागरी मासे" }, { slug: "river", name: "नदीतील मासे" }, { slug: "shellfish", name: "कोळंबी / खेकडा" }]}
          onClose={() => setAdding(false)}
          onAdded={(id) => {
            setAdding(false); setQ(""); setFilter("all"); setFlash(id);
            setTimeout(() => {
              const el = [document.getElementById(`fish-${id}`), document.getElementById(`fish-m-${id}`)].find((e) => e && e.offsetParent !== null);
              el?.scrollIntoView({ behavior: "smooth", block: "center" });
            }, 400);
            setTimeout(() => setFlash(null), 3500);
          }} />
      )}
    </section>
  );
}
