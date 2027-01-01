"use client";

import { useTr } from "@/components/admin/Lang";
import { shortBranch } from "@/lib/branchName";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, Plus, Trash2, XCircle } from "lucide-react";
import { cancelTransferAction, createTransferAction, receiveTransferAction } from "./actions";

type Opt = { id: number; name: string };
type Line = { key: number; fishId: string; qty: string };
const inp = "h-11 w-full rounded-lg border border-[#172B3A]/15 bg-white px-3 outline-none focus:border-[#0EA5A0] focus:ring-2 focus:ring-[#0EA5A0]/20";
const l = "mb-1 block text-xs font-semibold text-[#7A8794]";
let k = 1;

/** `left[branchId][fishId]` = kg available right now (null when today's closing is already entered). */
export function TransferForm({ fish, branches, fromOptions, left, isHead }: {
  fish: Opt[]; branches: Opt[]; fromOptions: Opt[]; left: Record<number, Record<number, number | null>>; isHead: boolean;
}) {
  const tr = useTr();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [from, setFrom] = useState(String(fromOptions[0]?.id ?? ""));
  const stockOf = (fishId: string) => left[Number(from)]?.[Number(fishId)];
  const inStock = fish.filter((f) => (stockOf(String(f.id)) ?? 0) > 0);
  const firstFish = () => String(inStock[0]?.id ?? fish[0]?.id ?? "");
  const [to, setTo] = useState(String(branches.find((b) => String(b.id) !== from)?.id ?? ""));
  const [lines, setLines] = useState<Line[]>([{ key: k++, fishId: firstFish(), qty: "" }]);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const num = (v: string) => Number(v) || 0;
  const set = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const totalKg = lines.reduce((a, x) => a + num(x.qty), 0);
  const toOptions = branches.filter((b) => String(b.id) !== from);

  const submit = () => {
    setMsg({});
    start(async () => {
      const r = await createTransferAction({
        fromBranchId: isHead ? Number(from) : undefined, toBranchId: Number(to), note: note || undefined,
        lines: lines.filter((x) => num(x.qty) > 0).map((x) => ({ fishId: Number(x.fishId), qty: num(x.qty) })),
      });
      if (!r.ok) { setMsg({ err: r.error }); return; }
      setMsg({ ok: tr("हस्तांतरण #{0} पाठवले. माल आता «वाटेत» आहे; मिळणाऱ्या शाखेने «माल मिळाला» दाबल्यावर त्यांच्या स्टॉकमध्ये जोडला जाईल.", r.id) });
      setLines([{ key: k++, fishId: firstFish(), qty: "" }]); setNote("");
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <label className="block"><span className={l}>{tr("कडून (पाठवणारी शाखा)")}</span>
          {isHead ? (
            <select value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value === to) setTo(String(branches.find((b) => String(b.id) !== e.target.value)?.id ?? "")); }} className={inp}>
              {fromOptions.map((b) => <option key={b.id} value={b.id}>{tr(shortBranch(b.name))}</option>)}
            </select>
          ) : <p className={inp + " flex items-center bg-[#F5F7FA] font-bold"}>{tr(fromOptions[0]?.name)}</p>}
        </label>
        <ArrowRight className="mx-auto mb-3 hidden size-5 text-[#0EA5A0] sm:block" />
        <label className="block"><span className={l}>{tr("कडे (मिळणारी शाखा)")}</span>
          <select value={to} onChange={(e) => setTo(e.target.value)} className={inp}>
            {toOptions.map((b) => <option key={b.id} value={b.id}>{tr(shortBranch(b.name))}</option>)}
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <div className="hidden grid-cols-[1fr_140px_160px_44px] gap-2 px-1 text-xs font-semibold text-[#7A8794] md:grid"><span>{tr("मासा")}</span><span>{tr("प्रमाण (kg)")}</span><span>{tr("आत्ता शिल्लक")}</span><span /></div>
        {lines.map((x) => {
          const avail = stockOf(x.fishId);
          const over = avail !== undefined && avail !== null && num(x.qty) > avail + 1e-9;
          return (
            <div key={x.key} className="grid grid-cols-2 gap-2 rounded-xl bg-[#F5F7FA] p-2 md:grid-cols-[1fr_140px_160px_44px] md:bg-transparent md:p-0">
              <select value={x.fishId} onChange={(e) => set(x.key, { fishId: e.target.value })} className={inp + " col-span-2 md:col-span-1"} aria-label={tr("मासा")}>
                {fish.map((f) => { const a = stockOf(String(f.id)); return <option key={f.id} value={f.id}>{tr(f.name)}{a ? ` (${a.toFixed(2)} kg)` : tr(" — स्टॉक नाही")}</option>; })}
              </select>
              <input value={x.qty} onChange={(e) => set(x.key, { qty: e.target.value })} type="number" step="0.01" min="0" placeholder="kg" className={inp + (over ? " border-red-400 ring-2 ring-red-200" : "")} aria-label={tr("प्रमाण")} />
              <p className={`flex h-11 items-center text-sm font-bold tabular-nums ${avail === null ? "text-red-600" : !avail ? "text-[#7A8794]" : "text-[#0B7F7B]"}`}>
                {avail === null ? tr("क्लोजिंग भरले") : avail === undefined || avail <= 0 ? tr("स्टॉक नाही") : `${avail.toFixed(2)} kg`}
              </p>
              <button type="button" onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((y) => y.key !== x.key) : ls))} aria-label="Remove" className="grid h-11 place-items-center rounded-lg text-[#DC5252] hover:bg-[#DC5252]/10"><Trash2 className="size-4" /></button>
            </div>
          );
        })}
        <button type="button" onClick={() => setLines((ls) => [...ls, { key: k++, fishId: firstFish(), qty: "" }])} className="flex !min-h-0 h-10 items-center gap-1.5 rounded-lg border border-dashed border-[#0EA5A0] px-4 text-sm font-bold text-[#0B7F7B] hover:bg-[#0EA5A0]/8"><Plus className="size-4" />{" "}{tr("आणखी मासा जोडा")}</button>
      </div>

      <label className="block"><span className={l}>{tr("टीप (ऐच्छिक)")}</span><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={tr("उदा. गाडी नं. / कोणाबरोबर पाठवले")} className={inp} /></label>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#071D2B] p-4 text-white">
        <p className="text-sm text-white/70">{tr("एकूण")}{" "}<span className="text-2xl font-extrabold tabular-nums text-white">{totalKg.toFixed(2)} kg</span></p>
        <button type="button" onClick={submit} disabled={pending || totalKg <= 0 || !to} className="flex h-12 items-center gap-2 rounded-xl bg-[#16A36A] px-6 font-extrabold hover:brightness-110 disabled:opacity-50">{pending && <Loader2 className="size-5 animate-spin" />}{" "}{tr("माल पाठवा")}</button>
      </div>
      {msg.ok && <p className="rounded-xl bg-[#16A36A]/10 px-4 py-3 text-sm font-bold text-[#16A36A]">{msg.ok}</p>}
      {msg.err && <p role="alert" className="rounded-xl bg-[#DC5252]/10 px-4 py-3 text-sm font-bold text-[#DC5252]">{msg.err}</p>}
    </div>
  );
}

export function TransferButtons({ id, canReceive, canCancel }: { id: number; canReceive: boolean; canCancel: boolean }) {
  const tr = useTr();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => { const r = await fn(); setErr(r.ok ? "" : r.error ?? ""); router.refresh(); });
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canReceive && (
        <button disabled={pending} onClick={() => { if (window.confirm(tr("हस्तांतरण #{0}: माल मिळाला? तो तुमच्या आजच्या स्टॉकमध्ये जोडला जाईल.", id))) run(() => receiveTransferAction(id)); }}
          className="flex !min-h-0 h-9 items-center gap-1.5 rounded-lg bg-[#16A36A] px-3 text-sm font-bold text-white hover:brightness-110">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}{" "}{tr("माल मिळाला")}
        </button>
      )}
      {canCancel && (
        <button disabled={pending} onClick={() => { if (window.confirm(tr("हस्तांतरण #{0} रद्द करायचे? माल पाठवणाऱ्या शाखेच्या स्टॉकमध्ये परत जोडला जाईल.", id))) run(() => cancelTransferAction(id)); }}
          className="flex !min-h-0 h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-sm font-bold text-red-600 hover:bg-red-50">
          <XCircle className="size-4" />{" "}{tr("रद्द")}
        </button>
      )}
      {err && <span className="max-w-[260px] text-xs font-bold text-red-600">{err}</span>}
    </div>
  );
}
