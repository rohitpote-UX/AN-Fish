"use client";

import { useTr } from "@/components/admin/Lang";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banknote, CheckCircle2, Loader2, Printer, Smartphone, Wallet, X } from "lucide-react";
import type { BillData } from "@/lib/pos";
import { PrintPageStyle, Receipt } from "./Receipt";
import { optsFrom } from "@/lib/billRender";
import type { BranchSettings } from "@/lib/branchSettings";
import { payBillAction } from "./actions";
import { printBill } from "@/lib/btPrinter";

const r2 = (n: number) => Math.round(n * 100) / 100;
const inr = (n: number) => `₹${r2(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const clean = (v: string) => v.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");

/**
 * "₹X वसूल करा": the cashier enters cash and/or UPI. Typing one box fills the other with the rest,
 * extra cash shows as change to give back, and a discount (सवलत) can still be applied here.
 */
function PaymentModal({ bill, onPaid, onClose }: { bill: BillData; onPaid: (b: BillData) => void; onClose: () => void }) {
  const tr = useTr();
  const [extraStr, setExtraStr] = useState("");
  const [extra, setExtra] = useState(0);              // applied discount
  const due = r2(bill.total - extra);
  const [cashStr, setCashStr] = useState(String(bill.total));
  const [upiStr, setUpiStr] = useState("");
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const cash = Number(cashStr) || 0, upi = Number(upiStr) || 0;
  const given = r2(cash + upi);
  const left = r2(due - given);                        // > 0: still to collect, < 0: change
  const change = left < 0 && upi <= due ? -left : 0;
  const ok = left <= 0.009 && upi <= due + 0.009;
  const preset = cash === due && upi === 0 ? "cash" : upi === due && cash === 0 ? "upi" : due > 0 && Math.abs(cash - upi) <= 1 && given === due ? "half" : "";

  const setSplit = (c: number, u: number) => { setCashStr(c ? String(r2(c)) : ""); setUpiStr(u ? String(r2(u)) : ""); };
  const onCash = (v: string) => { const c = Number(clean(v)) || 0; setCashStr(clean(v)); setUpiStr(c < due ? String(r2(due - c)) : ""); };
  const onUpi = (v: string) => { const u = Math.min(Number(clean(v)) || 0, due); setUpiStr(clean(v)); setCashStr(u < due ? String(r2(due - u)) : ""); };
  const applyDiscount = () => {
    const x = Math.min(Math.max(Number(extraStr) || 0, 0), bill.total);
    setExtra(x); const d = r2(bill.total - x);
    // keep the chosen mode, re-spread over the new amount
    if (preset === "upi") setSplit(0, d); else if (preset === "half") setSplit(Math.ceil(d / 2), d - Math.ceil(d / 2)); else setSplit(d, 0);
  };
  const submit = () => {
    setErr("");
    const u = r2(upi), c = r2(due - u); // cash kept = due − UPI; anything above is change
    start(async () => { const r = await payBillAction(bill.id, c, u, extra); if (r.ok) onPaid(r.bill); else setErr(r.error); });
  };

  const stat = (label: string, value: string, cls = "") => (
    <div className="rounded-2xl bg-[#F3F1EC] px-2 py-3 text-center ring-1 ring-[#172B3A]/8"><p className="text-sm font-semibold text-[#172B3A]/65">{label}</p><p className={`text-lg font-extrabold tabular-nums ${cls}`}>{value}</p></div>
  );
  const pbtn = (id: string, label: string, fn: () => void) => (
    <button type="button" onClick={fn} className={`!min-h-0 h-14 rounded-2xl text-base font-extrabold ring-1 ${preset === id ? "bg-[#0EA5A0]/10 text-[#0B7F7B] ring-2 ring-[#0B7F7B]" : "bg-white text-[#172B3A]/80 ring-[#172B3A]/12 hover:ring-[#0EA5A0]"}`}>{label}</button>
  );
  const field = "h-16 w-full rounded-2xl border border-[#172B3A]/12 bg-white px-5 text-2xl font-extrabold tabular-nums outline-none focus:border-[#0EA5A0] focus:ring-2 focus:ring-[#0EA5A0]/20";

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 px-3 pb-[calc(0.75rem+var(--sab))] pt-[calc(0.75rem+var(--sat))] print:hidden" onClick={onClose}>
      <div className="max-h-[calc(96dvh-var(--sat)-var(--sab))] w-full max-w-lg overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#172B3A]/10 pb-4">
          <h2 className="text-2xl font-extrabold tabular-nums">{inr(due)}{" "}{tr("वसूल करा")}</h2>
          <button onClick={onClose} aria-label="Close" className="grid size-12 place-items-center rounded-full bg-[#F3F1EC] hover:bg-[#E8E4DC]"><X className="size-5" /></button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          {stat(tr("बिल"), inr(due))}
          {stat(tr("देत आहेत"), inr(given))}
          {change > 0 ? stat(tr("परत द्या"), inr(change), "text-amber-700") : stat(tr("बाकी"), inr(Math.max(0, left)), left > 0.009 ? "text-[#DC5252]" : "text-[#0B7F7B]")}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          {pbtn("cash", tr("पूर्ण रोख"), () => setSplit(due, 0))}
          {pbtn("upi", tr("पूर्ण UPI"), () => setSplit(0, due))}
          {pbtn("half", tr("निम्मे-निम्मे"), () => setSplit(Math.ceil(due / 2), due - Math.ceil(due / 2)))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className={`block rounded-2xl p-3 ring-1 ${cash > 0 ? "bg-[#0EA5A0]/6 ring-[#0EA5A0]/50" : "ring-[#172B3A]/12"}`}>
            <span className="mb-2 flex items-center gap-2 font-extrabold text-[#0B7F7B]"><Banknote className="size-5" />{" "}{tr("रोख")}</span>
            <input value={cashStr} onChange={(e) => onCash(e.target.value)} onFocus={(e) => e.target.select()} inputMode="decimal" placeholder="0" aria-label={tr("रोख")} className={field} />
          </label>
          <label className={`block rounded-2xl p-3 ring-1 ${upi > 0 ? "bg-[#3B82C4]/6 ring-[#3B82C4]/50" : "ring-[#172B3A]/12"}`}>
            <span className="mb-2 flex items-center gap-2 font-extrabold text-[#172B3A]/80"><Smartphone className="size-5" />{" "}{tr("UPI / ऑनलाइन")}</span>
            <input value={upiStr} onChange={(e) => onUpi(e.target.value)} onFocus={(e) => e.target.select()} inputMode="decimal" placeholder="0" aria-label="UPI" className={field} />
          </label>
        </div>

        <div className="mt-4">
          <p className="mb-1.5 text-sm font-bold text-[#172B3A]/70">{tr("सवलत (₹)")}{extra > 0 && <span className="ml-2 text-[#0B7F7B]">− {inr(extra)}{" "}{tr("लागू")}</span>}</p>
          <div className="flex gap-3">
            <input value={extraStr} onChange={(e) => setExtraStr(clean(e.target.value))} inputMode="decimal" placeholder="0" aria-label={tr("सवलत")} className="h-14 min-w-0 flex-1 rounded-2xl border border-[#172B3A]/12 px-5 text-lg tabular-nums outline-none focus:border-[#0EA5A0]" />
            <button type="button" onClick={applyDiscount} disabled={(Number(extraStr) || 0) === extra} className="!min-h-0 h-14 rounded-2xl px-6 font-extrabold text-[#172B3A]/80 ring-1 ring-[#172B3A]/12 hover:ring-[#0EA5A0] disabled:opacity-40">{tr("लागू करा")}</button>
          </div>
        </div>

        {err && <p role="alert" className="mt-3 rounded-xl bg-[#DC5252]/10 px-3 py-2 text-sm font-bold text-[#DC5252]">{err}</p>}
        {!ok && <p className="mt-3 text-sm font-bold text-[#DC5252]">{upi > due + 0.009 ? tr("UPI रक्कम बिलापेक्षा जास्त असू शकत नाही") : tr("अजून {0} बाकी आहे", inr(left))}</p>}
        <button onClick={submit} disabled={!ok || pending} className="mt-5 flex !min-h-0 h-16 w-full items-center justify-center gap-2 rounded-2xl bg-[#16A36A] text-xl font-extrabold text-white shadow-lg shadow-[#16A36A]/25 hover:brightness-110 disabled:opacity-50">
          {pending && <Loader2 className="size-5 animate-spin" />}{" "}{tr("पेमेंट निश्चित करा ·")}{" "}{inr(due)}
        </button>
      </div>
    </div>
  );
}

const paidText = (b: BillData) =>
  b.mode === "split" ? `रोख ${inr(b.cash)} + UPI ${inr(b.upi)}` : b.mode === "cash" ? "रोख" : b.mode === "upi" ? "UPI" : "इतर";

/** Receipt preview + print, then collect the money. The print copy lives in a print-only block so nothing else is printed. */
export function ReceiptDialog({ bill, settings, onClose, primary, canCollect = false, startWith }: {
  bill: BillData; settings: BranchSettings; onClose: () => void; primary?: { label: string; onClick: () => void }; canCollect?: boolean;
  /** Counter shortcuts: "print" prints straight away, "pay" opens the payment window straight away. */
  startWith?: "print" | "pay";
}) {
  const tr = useTr();
  const router = useRouter();
  const [cur, setCur] = useState(bill);
  const unpaid = !cur.paid && !cur.isVoid;
  const [payOpen, setPayOpen] = useState(startWith === "pay" && !bill.paid && !bill.isVoid);
  const [printing, setPrinting] = useState(false);
  const [printErr, setPrintErr] = useState("");
  // Bluetooth printer if chosen on this device (no dialog), else the browser's print.
  const doPrint = async (b: BillData = cur) => {
    setPrintErr(""); setPrinting(true);
    const err = await printBill(b, optsFrom(settings));
    setPrinting(false);
    if (err) setPrintErr(err);
  };
  useEffect(() => {
    if (startWith !== "print") return;
    const t = setTimeout(() => { void doPrint(bill); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startWith]);
  const [reprint, setReprint] = useState(false);
  return (
    <>
      <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 px-4 pb-[calc(0.75rem+var(--sab))] pt-[calc(0.75rem+var(--sat))] print:hidden" onClick={onClose}>
        <div className="flex max-h-[calc(96dvh-var(--sat)-var(--sab))] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b border-[#172B3A]/10 px-5 py-3">
            <h2 className="text-lg font-bold">{tr("बिल क्र.")}{" "}{cur.billNo} · {inr(cur.total)}</h2>
            <button onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-lg hover:bg-[#172B3A]/5"><X className="size-5" /></button>
          </div>
          <div className="min-h-[140px] flex-1 overflow-y-auto bg-[#E9EDF0] p-4">
            <div className="mx-auto w-fit shadow-md"><Receipt bill={cur} opts={optsFrom(settings)} /></div>
          </div>
          <div className="space-y-3 border-t border-[#172B3A]/10 p-4">
            {unpaid && canCollect && <p className="font-extrabold">{tr("१. बिल प्रिंट करा")}</p>}
            <button onClick={() => void doPrint()} disabled={printing} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#071D2B] text-base font-extrabold text-white hover:bg-[#0EA5A0] disabled:opacity-70">{printing ? <Loader2 className="size-5 animate-spin" /> : <Printer className="size-5" />} {printing ? tr("प्रिंट होत आहे…") : tr("प्रिंट करा")} <span className="text-xs font-semibold text-white/60">({settings.paperMm} mm)</span></button>
            {printErr && (
              <p role="alert" className="flex flex-wrap items-center gap-2 rounded-xl bg-[#DC5252]/10 px-3 py-2 text-sm font-bold text-[#DC5252]">
                {printErr}
                <button onClick={() => window.print()} className="!min-h-0 h-8 rounded-lg bg-white px-3 text-xs font-bold text-[#172B3A] ring-1 ring-[#172B3A]/15">{tr("साध्या पद्धतीने प्रिंट")}</button>
              </p>
            )}
            {unpaid && canCollect && (
              <>
                <p className="font-extrabold">{tr("२. पैसे घ्या")}</p>
                <button onClick={() => setPayOpen(true)} className="flex h-16 w-full items-center justify-center gap-2 rounded-xl bg-[#16A36A] text-lg font-extrabold text-white hover:brightness-110"><Wallet className="size-5" />{" "}{tr("पैसे घ्या ·")}{" "}{inr(cur.total)}</button>
              </>
            )}
            {unpaid && !canCollect && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">{tr("या बिलाचे पैसे अजून घेतलेले नाहीत.")}</p>}
            {cur.paid && !cur.isVoid && (
              <p className="flex items-center justify-center gap-2 rounded-xl bg-[#16A36A]/10 px-3 py-2.5 text-base font-extrabold text-[#16A36A]"><CheckCircle2 className="size-5" />{" "}{tr("पैसे मिळाले ·")}{" "}{tr(paidText(cur))}</p>
            )}
            {reprint && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">{tr("सवलत दिल्यामुळे बिलाची रक्कम बदलली. नवीन बिल प्रिंट करून ग्राहकाला द्या.")}</p>}
            {primary && (!unpaid || !canCollect) && <button onClick={primary.onClick} className="h-14 w-full rounded-xl bg-[#16A36A] text-base font-extrabold text-white hover:brightness-110">{tr(primary.label)}</button>}
          </div>
        </div>
      </div>
      {payOpen && <PaymentModal bill={cur} onClose={() => setPayOpen(false)} onPaid={(b) => { setReprint(b.total !== cur.total); setCur(b); setPayOpen(false); router.refresh(); if (settings.autoPrint && startWith === "pay") setTimeout(() => { void doPrint(b); }, 300); }} />}
      <div className="hidden print:block"><PrintPageStyle widthMm={settings.paperMm} /><Receipt bill={cur} opts={optsFrom(settings)} print /></div>
    </>
  );
}
