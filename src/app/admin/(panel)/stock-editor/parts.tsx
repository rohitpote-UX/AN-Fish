"use client";

import { useCallback, useSyncExternalStore } from "react";
import { ChevronDown } from "lucide-react";
import { FishPhoto } from "../fish/FishPhoto";

/* ------------------------------------------------------------------ types + maths */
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
export type Vals = { price: string; opening: string; added: string; closing: string; soldOut: boolean };
export type Filter = "all" | "stock" | "low" | "out" | "empty";
export type Status = Exclude<Filter, "all">;

export const num = (v: string) => { const n = Number(v); return v === "" || !Number.isFinite(n) ? 0 : n; };
export const fromRow = (r: StockRow): Vals => ({ price: r.price ? String(r.price) : "", opening: r.opening ? String(r.opening) : "", added: r.added ? String(r.added) : "", closing: r.closing === null ? "" : String(r.closing), soldOut: r.soldOut });
export const same = (a: Vals, b: Vals) => num(a.price) === num(b.price) && num(a.opening) === num(b.opening) && num(a.added) === num(b.added) && a.closing === b.closing && a.soldOut === b.soldOut;
export const kg = (n: number) => `${n.toFixed(2)} kg`;

/** Keep only a non-negative decimal: digits and one dot (a comma counts as the dot). */
export const clean = (s: string) => {
  let t = s.replace(/,/g, ".").replace(/[^\d.]/g, "");
  const i = t.indexOf(".");
  if (i >= 0) t = t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, "");
  return t;
};

export function calc(r: StockRow, v: Vals, usesBills: boolean, lowKg: number) {
  const supply = num(v.opening) + num(v.added) + r.transfer;
  const left = supply - r.wastage - r.billed;
  const over = v.closing !== "" && num(v.closing) > supply - r.wastage + 1e-9;
  const sold = usesBills ? r.billed : v.closing === "" || over ? null : Math.max(0, supply - r.wastage - num(v.closing));
  const variance = usesBills && v.closing !== "" && !over ? left - num(v.closing) : null;
  const out = v.soldOut || (v.closing !== "" && num(v.closing) === 0) || (supply > 0 && left <= 1e-9);
  const status: Status = supply <= 0 || num(v.price) <= 0 ? (supply > 0 && out ? "out" : "empty") : out ? "out" : left < lowKg ? "low" : "stock";
  return { supply, left, over, sold, variance, out, status };
}
export type Calc = ReturnType<typeof calc>;

export const STATUS: Record<Status, { label: string; pill: string; dot: string }> = {
  stock: { label: "स्टॉक आहे", pill: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-500" },
  low: { label: "कमी", pill: "bg-amber-100 text-amber-800", dot: "bg-amber-400" },
  out: { label: "संपले", pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
  empty: { label: "भरलेले नाही", pill: "bg-[#172B3A]/6 text-[#7A8794]", dot: "bg-[#172B3A]/25" },
};

/* ------------------------------------------------------------------ localStorage flags (SSR-safe) */
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
};
const readFlag = (key: string) => { try { return localStorage.getItem(key) === "1"; } catch { return false; } };
export function writeFlag(key: string, on: boolean) {
  try { if (on) localStorage.setItem(key, "1"); else localStorage.removeItem(key); } catch { /* private mode */ }
  listeners.forEach((l) => l());
}
/** A boolean remembered in localStorage; `false` while server-rendering / hydrating. */
export function useStoredFlag(key: string): [boolean, (on: boolean) => void] {
  const v = useSyncExternalStore(subscribe, () => readFlag(key), () => false);
  const set = useCallback((on: boolean) => writeFlag(key, on), [key]);
  return [v, set];
}

/* ------------------------------------------------------------------ shared bits */
export type RowProps = {
  r: StockRow; v: Vals; c: Calc; set: (p: Partial<Vals>) => void;
  usesBills: boolean; lowKg: number; prevLabel: string | null;
  auto: boolean; // opening is pre-filled from the previous day's balance and not yet saved
  flash: boolean; open: boolean; toggle: () => void; showAll: boolean;
};

const inpBase = "w-full rounded-xl border bg-white px-3 tabular-nums outline-none focus:border-[#0EA5A0] focus:ring-2 focus:ring-[#0EA5A0]/20";

/** Numeric text input — no `name`: the form posts the hidden fields rendered by <HiddenFields/>. */
function NumInput({ value, onChange, placeholder, big, auto, label }: { value: string; onChange: (v: string) => void; placeholder?: string; big?: boolean; auto?: boolean; label: string }) {
  return (
    <input type="text" inputMode="decimal" autoComplete="off" aria-label={label} value={value} placeholder={placeholder} onChange={(e) => onChange(clean(e.target.value))}
      onFocus={(e) => e.currentTarget.select()}
      className={`${inpBase} ${big ? "h-12 text-lg font-extrabold" : "h-10 text-base font-semibold"} ${auto ? "border-[#0EA5A0]/50 bg-[#0EA5A0]/6 text-[#0B7F7B]" : "border-[#172B3A]/12 text-[#172B3A]"}`} />
  );
}

/** Whatever extra info a folded row carries, so a dot can hint that "अधिक" has something in it. */
const hasExtras = (r: StockRow, v: Vals, c: Calc) => r.wastage > 0 || v.closing !== "" || v.soldOut || (c.variance !== null && Math.abs(c.variance) > 0.005);

function OpeningHint({ r, v, auto, prevLabel, set }: { r: StockRow; v: Vals; auto: boolean; prevLabel: string | null; set: (p: Partial<Vals>) => void }) {
  if (auto && num(v.opening) === r.prevLeft) return <span className="mt-1 inline-flex items-center rounded-full bg-[#0EA5A0]/12 px-2 py-0.5 text-[11px] font-semibold text-[#0B7F7B]">{prevLabel === "काल" || !prevLabel ? "कालची" : `${prevLabel} ची`} शिल्लक</span>;
  if (r.prevLeft !== null && r.prevLeft !== undefined && r.prevLeft > 0 && num(v.opening) !== r.prevLeft)
    return <button type="button" onClick={() => set({ opening: String(r.prevLeft) })} className="mt-1 !min-h-0 text-[11px] font-semibold text-[#0B7F7B] hover:underline">{prevLabel ?? "काल"}: {r.prevLeft} kg ↩</button>;
  return null;
}

function TransferNote({ t }: { t: number }) {
  if (Math.abs(t) <= 0.004) return null;
  return <p className={`mt-1 text-[11px] font-semibold ${t > 0 ? "text-[#0B7F7B]" : "text-red-600"}`}>{t > 0 ? `+ ${t.toFixed(2)} kg दुसऱ्या शाखेतून आले` : `− ${(-t).toFixed(2)} kg दुसऱ्या शाखेला पाठवले`}</p>;
}

function LeftPill({ c, lowKg, compact }: { c: Calc; lowKg: number; compact?: boolean }) {
  const cls = c.supply <= 0 ? STATUS.empty.pill : c.left <= 1e-9 ? STATUS.out.pill : c.left < lowKg ? STATUS.low.pill : STATUS.stock.pill;
  return <span className={`inline-block whitespace-nowrap rounded-lg font-extrabold tabular-nums ${compact ? "px-2.5 py-1 text-sm" : "px-3 py-1.5 text-base"} ${cls}`}>{c.supply <= 0 ? "—" : c.left <= 1e-9 ? "संपले" : kg(c.left)}</span>;
}

function StatusPill({ s }: { s: Status }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[s].pill}`}><span className={`size-1.5 rounded-full ${STATUS[s].dot}`} />{STATUS[s].label}</span>;
}

/* the folded fields, as cells (wide table) or as tiles (card / expanded row) */
const Wastage = ({ r }: { r: StockRow }) => (r.wastage > 0 ? <span className="text-red-600">− {r.wastage.toFixed(2)} kg</span> : <span className="text-[#172B3A]/30">—</span>);
const Sold = ({ r, c, usesBills }: { r: StockRow; c: Calc; usesBills: boolean }) =>
  c.over ? <span className="text-red-600">जास्त!</span> : c.sold === null || (usesBills && r.billed === 0) ? <span className="text-[#172B3A]/30">—</span> : <span className="text-[#E9A23B]">− {c.sold.toFixed(2)} kg</span>;
function Closing({ v, c, set }: { v: Vals; c: Calc; set: (p: Partial<Vals>) => void }) {
  return (
    <>
      <NumInput label="क्लोजिंग स्टॉक (मोजणी, kg)" value={v.closing} onChange={(x) => set({ closing: x })} placeholder="संध्याकाळी" />
      {c.over && <p className="mt-1 text-[11px] font-semibold text-red-600">उपलब्ध मालापेक्षा जास्त</p>}
      {c.variance !== null && Math.abs(c.variance) > 0.005 && (
        <p className={`mt-1 text-[11px] font-semibold ${c.variance > 0 ? "text-red-600" : "text-amber-700"}`}>तफावत {c.variance > 0 ? "−" : "+"}{Math.abs(c.variance).toFixed(2)} kg</p>
      )}
    </>
  );
}
function Avail({ v, c, set }: { v: Vals; c: Calc; set: (p: Partial<Vals>) => void }) {
  return (
    <label className="flex !min-h-0 cursor-pointer items-center gap-2 text-sm font-semibold">
      <input type="checkbox" checked={v.soldOut} onChange={(e) => set({ soldOut: e.target.checked })} className="size-5 accent-[#0EA5A0]" />
      <span className={c.out ? "text-red-600" : "text-[#0B7F7B]"}>{c.out ? "संपले" : "उपलब्ध"}</span>
    </label>
  );
}

function ExtraTiles({ r, v, c, set, usesBills }: Pick<RowProps, "r" | "v" | "c" | "set" | "usesBills">) {
  const tile = "rounded-xl bg-[#F5F7FA] px-3 py-2.5";
  const l = "mb-1 block text-[11px] font-semibold text-[#7A8794]";
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      <div className={tile}><span className={l}>वाया गेले (−)</span><p className="text-sm font-extrabold tabular-nums"><Wastage r={r} /></p></div>
      <div className={tile}><span className={l}>काउंटर विक्री (−)</span><p className="text-sm font-extrabold tabular-nums"><Sold r={r} c={c} usesBills={usesBills} /></p></div>
      <div className={tile}><span className={l}>क्लोजिंग (मोजणी, kg)</span><Closing v={v} c={c} set={set} /></div>
      <div className={tile}><span className={l}>विक्रीसाठी</span><div className="flex h-10 items-center"><Avail v={v} c={c} set={set} /></div></div>
    </div>
  );
}

function MoreButton({ open, toggle, dot, full }: { open: boolean; toggle: () => void; dot: boolean; full?: boolean }) {
  return (
    <button type="button" onClick={toggle} aria-expanded={open}
      className={`relative flex !min-h-0 items-center justify-center gap-1 rounded-xl text-sm font-semibold ${full ? "h-11 w-full bg-[#F5F7FA] text-[#172B3A]/75" : "h-9 px-3 text-[#172B3A]/70 hover:bg-[#172B3A]/5"}`}>
      अधिक <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      {dot && !open && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#0EA5A0]" />}
    </button>
  );
}

/* ------------------------------------------------------------------ laptop: slim table row */
export function TableRow(p: RowProps) {
  const { r, v, c, set, lowKg, flash, open, toggle, showAll, usesBills } = p;
  const cols = showAll ? 9 : 6;
  return (
    <>
      <tr id={`fish-${r.fishId}`} className={`border-t border-[#172B3A]/8 align-top transition-colors duration-700 ${flash ? "bg-[#16A36A]/12" : ""}`}>
        <td className="px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <FishPhoto fishId={r.fishId} name={r.nameMr} image={r.image ?? null} size={40} />
            <div className="min-w-0"><p className="font-extrabold leading-tight text-[#172B3A]">{r.nameMr}</p><p className="text-xs text-[#7A8794]">{r.nameEn}</p></div>
          </div>
        </td>
        <td className="w-32 px-2 py-2.5"><NumInput label="भाव ₹/kg" value={v.price} onChange={(x) => set({ price: x })} placeholder="₹" /></td>
        <td className="w-36 px-2 py-2.5"><NumInput label="सुरुवात (kg)" value={v.opening} onChange={(x) => set({ opening: x })} auto={p.auto && num(v.opening) === r.prevLeft} /><OpeningHint {...p} /></td>
        <td className="w-36 px-2 py-2.5"><NumInput label="नवीन आवक (kg)" value={v.added} onChange={(x) => set({ added: x })} /><TransferNote t={r.transfer} /></td>
        {showAll && (
          <>
            <td className="px-2 py-2.5 pt-4 text-center text-sm font-extrabold tabular-nums"><Wastage r={r} /></td>
            <td className="px-2 py-2.5 pt-4 text-center text-sm font-extrabold tabular-nums"><Sold r={r} c={c} usesBills={usesBills} /></td>
            <td className="w-36 px-2 py-2.5"><Closing v={v} c={c} set={set} /></td>
          </>
        )}
        <td className="px-2 py-2.5">
          <div className="flex flex-col items-start gap-1"><LeftPill c={c} lowKg={lowKg} compact /><span className="text-[11px] font-semibold text-[#7A8794]">{STATUS[c.status].label}</span></div>
        </td>
        <td className="px-2 py-2.5 text-right">
          {showAll ? <div className="flex h-10 items-center justify-end"><Avail v={v} c={c} set={set} /></div> : <MoreButton open={open} toggle={toggle} dot={hasExtras(r, v, c)} />}
        </td>
      </tr>
      {!showAll && open && (
        <tr className={flash ? "bg-[#16A36A]/12" : "bg-[#FAFBFB]"}>
          <td colSpan={cols} className="px-3 pb-3 pt-1"><ExtraTiles r={r} v={v} c={c} set={set} usesBills={usesBills} /></td>
        </tr>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ phone: one card per fish */
export function Card(p: RowProps) {
  const { r, v, c, set, lowKg, flash, open, toggle, showAll, usesBills } = p;
  const expanded = showAll || open;
  const l = "mb-1 block text-xs font-semibold text-[#7A8794]";
  return (
    <div id={`fish-m-${r.fishId}`} className={`rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#172B3A]/8 transition-colors duration-700 ${flash ? "!bg-[#16A36A]/12" : ""}`}>
      <div className="flex items-center gap-3">
        <FishPhoto fishId={r.fishId} name={r.nameMr} image={r.image ?? null} size={52} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-extrabold leading-tight text-[#172B3A]">{r.nameMr}</p>
          <p className="truncate text-xs text-[#7A8794]">{r.nameEn}</p>
        </div>
        <div className="flex flex-col items-end gap-1"><StatusPill s={c.status} />{c.supply > 0 && <LeftPill c={c} lowKg={lowKg} compact />}</div>
      </div>
      <div className="mt-3">
        <label className="block"><span className={l}>भाव ₹/किलो</span><NumInput big label="भाव ₹/किलो" value={v.price} onChange={(x) => set({ price: x })} placeholder="₹" /></label>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5 [&>*]:min-w-0">
        <div><span className={l}>सुरुवात (kg)</span><NumInput big label="सुरुवात (kg)" value={v.opening} onChange={(x) => set({ opening: x })} auto={p.auto && num(v.opening) === r.prevLeft} /><OpeningHint {...p} /></div>
        <div><span className={l}>नवीन आवक (kg)</span><NumInput big label="नवीन आवक (kg)" value={v.added} onChange={(x) => set({ added: x })} /><TransferNote t={r.transfer} /></div>
      </div>
      <div className="mt-3">
        {!showAll && <MoreButton full open={open} toggle={toggle} dot={hasExtras(r, v, c)} />}
        {expanded && <div className={showAll ? "" : "mt-2"}><ExtraTiles r={r} v={v} c={c} set={set} usesBills={usesBills} /></div>}
      </div>
    </div>
  );
}

/** The only named inputs: what the server action reads (fishId, price_, opening_, added_, closing_, soldOut_). */
/** `seen` = what the server had sent when the user changed the field (or now, if they did not): lets the save spot stale numbers. */
export function HiddenFields({ r, v, seen }: { r: StockRow; v: Vals; seen: Vals }) {
  const id = r.fishId;
  return (
    <>
      <input type="hidden" name="fishId" value={id} />
      <input type="hidden" name={`price_${id}`} value={v.price} />
      <input type="hidden" name={`opening_${id}`} value={v.opening} />
      <input type="hidden" name={`added_${id}`} value={v.added} />
      <input type="hidden" name={`closing_${id}`} value={v.closing} />
      {v.soldOut && <input type="hidden" name={`soldOut_${id}`} value="on" />}
      <input type="hidden" name={`seen_price_${id}`} value={seen.price} />
      <input type="hidden" name={`seen_opening_${id}`} value={seen.opening} />
      <input type="hidden" name={`seen_added_${id}`} value={seen.added} />
      <input type="hidden" name={`seen_closing_${id}`} value={seen.closing} />
      {seen.soldOut && <input type="hidden" name={`seen_soldOut_${id}`} value="on" />}
    </>
  );
}
