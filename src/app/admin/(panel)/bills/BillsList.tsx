"use client";
import { useTr } from "@/components/admin/Lang";
import { Receipt } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";

import { useState, useTransition } from "react";
import { Ban, Printer, Wallet } from "lucide-react";
import type { BillData } from "@/lib/pos";
import { ReceiptDialog } from "../pos/ReceiptDialog";
import type { BranchSettings } from "@/lib/branchSettings";
import { voidBillAction } from "../pos/actions";

const MODE: Record<string, string> = { cash: "रोख", upi: "UPI", other: "इतर", split: "रोख + UPI", unpaid: "पैसे बाकी" };
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function BillsList({ bills, settings, canVoid, showBranch, canCollect = false }: { bills: BillData[]; settings: Record<number, BranchSettings>; canVoid: boolean; showBranch: boolean; canCollect?: boolean }) {
  const tr = useTr();
  const [open, setOpen] = useState<BillData | null>(null);
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");

  const voidIt = (b: BillData) => {
    const reason = window.prompt(tr("बिल #{0} रद्द करण्याचे कारण लिहा:", b.billNo));
    if (reason === null) return;
    start(async () => {
      const r = await voidBillAction(b.id, reason);
      setErr(r.ok ? "" : r.error ?? tr("रद्द करता आले नाही"));
    });
  };

  const [filter, setFilter] = useState<"all" | "unpaid" | "paid" | "void">("all");
  const [qry, setQry] = useState("");
  if (bills.length === 0) return <p className="rounded-2xl bg-white p-12 text-center print:hidden text-[#7A8794] shadow-sm ring-1 ring-[#172B3A]/8">{tr("या दिवशी बिल नाही.")}</p>;
  const groups = {
    all: bills,
    unpaid: bills.filter((b) => !b.isVoid && !b.paid),
    paid: bills.filter((b) => !b.isVoid && b.paid),
    void: bills.filter((b) => b.isVoid),
  };
  const needle = qry.trim().toLowerCase();
  const shown = !needle ? groups[filter] : groups[filter].filter((b) => `${b.billNo} ${b.customerName ?? ""} ${b.customerPhone ?? ""} ${b.items.map((i) => i.name).join(" ")}`.toLowerCase().includes(needle));
  const tabs = [["all", tr("सर्व")], ["unpaid", tr("पैसे बाकी")], ["paid", tr("पैसे मिळाले")], ["void", tr("रद्द")]] as const;
  const kg = (q: number) => q.toFixed(3).replace(/\.?0+$/, "");
  const status = (b: BillData) => b.isVoid
    ? <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">{tr("रद्द")}</span>
    : !b.paid
      ? <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">{tr("पैसे बाकी")}</span>
      : <span className="inline-flex flex-col items-start"><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">{tr(MODE[b.mode])}</span>{b.mode === "split" && <span className="mt-0.5 text-[11px] font-semibold text-[#7A8794]">{tr("रोख")}{" "}{inr(b.cash)} + UPI {inr(b.upi)}</span>}</span>;
  const actions = (b: BillData) => (
    <div className="flex items-center justify-end gap-1.5">
      {canCollect && !b.isVoid && !b.paid && <button onClick={() => setOpen(b)} className="flex !min-h-0 h-9 items-center gap-1.5 rounded-lg bg-[#16A36A] px-3 text-sm font-bold text-white hover:brightness-110"><Wallet className="size-4" />{" "}{tr("पैसे घ्या")}</button>}
      <button onClick={() => setOpen(b)} aria-label={tr("पाहा / प्रिंट")} title={tr("पाहा / प्रिंट")} className="grid size-9 !min-h-0 place-items-center rounded-lg bg-[#071D2B] text-white hover:bg-[#0EA5A0]"><Printer className="size-4" /></button>
      {canVoid && !b.isVoid && <button onClick={() => voidIt(b)} disabled={pending} aria-label={tr("रद्द")} title={tr("बिल रद्द करा")} className="grid size-9 !min-h-0 place-items-center rounded-lg text-red-600 ring-1 ring-red-200 hover:bg-red-50"><Ban className="size-4" /></button>}
    </div>
  );
  return (
    <>
      {err && <p role="alert" className="mb-3 rounded-lg print:hidden bg-[#DC5252]/10 px-4 py-2 text-sm font-bold text-[#DC5252]">{err}</p>}
      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8 print:hidden">
        <div className="flex flex-wrap gap-2 border-b border-[#172B3A]/8 p-3">
          {tabs.map(([k, label]) => (
            <button key={k} onClick={() => setFilter(k)} className={`flex !min-h-0 h-9 items-center gap-2 rounded-full px-4 text-sm font-bold ${filter === k ? "bg-[#071D2B] text-white" : "bg-[#172B3A]/5 text-[#172B3A]/70 hover:bg-[#172B3A]/10"}`}>
              {label} <span className={`rounded-full px-1.5 text-xs ${filter === k ? "bg-white/20" : k === "unpaid" && groups.unpaid.length ? "bg-amber-200 text-amber-900" : "bg-white"}`}>{groups[k].length}</span>
            </button>
          ))}
        </div>
        <div className="border-b border-[#172B3A]/8 p-3"><input value={qry} onChange={(e) => setQry(e.target.value)} placeholder={tr("बिल क्र., ग्राहक किंवा मासा शोधा…")} aria-label={tr("बिल शोधा")} className="h-10 w-full rounded-xl border border-[#172B3A]/15 px-3.5 text-sm font-semibold outline-none focus:border-[#0EA5A0] sm:max-w-sm" /></div>
        {shown.length === 0 ? <EmptyState icon={Receipt} title={tr("या यादीत बिल नाही")} text={tr("दुसरा फिल्टर किंवा तारीख निवडून पहा.")} /> : (
          <>
            {/* desktop: table */}
            <table className="hidden w-full text-left text-sm md:table">
              <thead><tr className="bg-[#F5F7FA] text-xs font-semibold text-[#7A8794]"><th className="px-4 py-3">{tr("बिल क्र.")}</th><th className="px-3">{tr("वेळ")}</th>{showBranch && <th className="px-3">{tr("शाखा")}</th>}<th className="px-3">{tr("माल")}</th><th className="px-3 text-right">{tr("रक्कम")}</th><th className="px-3">{tr("पेमेंट")}</th><th className="px-4" /></tr></thead>
              <tbody>
                {shown.map((b) => (
                  <tr key={b.id} className={`border-t border-[#172B3A]/6 align-middle hover:bg-[#F7F9FA] ${b.isVoid ? "opacity-55" : ""}`}>
                    <td className="px-4 py-3"><span className="grid size-10 place-items-center rounded-xl bg-[#071D2B]/6 text-base font-extrabold">{b.billNo}</span></td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-[#172B3A]/80">{b.time}</td>
                    {showBranch && <td className="px-3 py-3 text-xs font-semibold text-[#7A8794]">{tr(b.branchName)}</td>}
                    <td className="max-w-[340px] px-3 py-3">
                      <p className="text-[#172B3A]/85">{b.items.map((i) => `${tr(i.name)} ${kg(i.qty)} kg`).join(", ")}</p>
                      {(b.customerName || b.customerPhone) && <p className="text-xs text-[#7A8794]">{[b.customerName, b.customerPhone].filter(Boolean).join(" · ")}</p>}
                      {b.isVoid && b.voidReason && <p className="text-xs font-semibold text-red-700">{tr("कारण:")}{" "}{tr(b.voidReason)}</p>}
                    </td>
                    <td className="px-3 py-3 text-right"><span className={`text-lg font-extrabold tabular-nums ${b.isVoid ? "line-through" : ""}`}>{inr(b.total)}</span>{b.discount > 0 && <p className="text-[11px] font-semibold text-[#7A8794]">{tr("सूट")}{" "}{inr(b.discount)}</p>}</td>
                    <td className="px-3 py-3">{status(b)}</td>
                    <td className="px-4 py-3">{actions(b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* phones: cards */}
            <ul className="divide-y divide-[#172B3A]/6 md:hidden">
              {shown.map((b) => (
                <li key={b.id} className={`p-4 ${b.isVoid ? "opacity-55" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#071D2B]/6 font-extrabold">{b.billNo}</span><div><p className="font-bold tabular-nums">{b.time}</p>{showBranch && <p className="text-xs text-[#7A8794]">{tr(b.branchName)}</p>}</div></div>
                    <div className="text-right"><p className={`text-lg font-extrabold tabular-nums ${b.isVoid ? "line-through" : ""}`}>{inr(b.total)}</p>{status(b)}</div>
                  </div>
                  <p className="mt-2 text-sm text-[#172B3A]/80">{b.items.map((i) => `${tr(i.name)} ${kg(i.qty)} kg`).join(", ")}</p>
                  {b.isVoid && b.voidReason && <p className="mt-1 text-xs font-semibold text-red-700">{tr("कारण:")}{" "}{tr(b.voidReason)}</p>}
                  <div className="mt-3">{actions(b)}</div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {open && <ReceiptDialog key={open.id} canCollect={canCollect} bill={open} settings={settings[open.branchId] ?? settings[0]} onClose={() => setOpen(null)} />}
    </>
  );
}
