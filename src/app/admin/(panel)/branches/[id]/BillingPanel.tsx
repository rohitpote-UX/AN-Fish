"use client";

import { useTr } from "@/components/admin/Lang";
import { useActionState, useState } from "react";
import { Trash2 } from "lucide-react";
import { deletePaymentAction, recordPaymentAction, setFeeAction, type FormState } from "../actions";

export type Payment = { id: number; month: string; amount: number; monthFee: number | null; paidOn: string; method: string | null; note: string | null };

const inp = "h-11 w-full rounded-lg border border-[#071C2C]/15 bg-white px-3 outline-none focus:border-[#0EA5A0]";

export function BillingPanel({ branchId, fee, payments, dues, currentMonth, today }: {
  branchId: number; fee: number; payments: Payment[]; dues: { month: string; due: number }[]; currentMonth: string; today: string;
}) {
  const tr = useTr();
  const [feeState, feeAction, feePending] = useActionState<FormState, FormData>(setFeeAction.bind(null, branchId), {});
  const [payState, payAction, payPending] = useActionState<FormState, FormData>(recordPaymentAction.bind(null, branchId), {});
  const [month, setMonth] = useState(dues[0]?.month ?? currentMonth);
  // What is left for the chosen month: the whole fee, or the rest after a part payment.
  const due = dues.find((d) => d.month === month)?.due ?? (payments.some((p) => p.month === month) ? 0 : fee);
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#071C2C]/10 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{tr("मासिक पेमेंट (फक्त Abnexa ला दिसते)")}</h2>
        {dues.length > 0 ? (
          <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">{tr("बाकी:")}{" "}{dues.map((d) => `${d.month} (${inr(d.due)})`).join(", ")}</span>
        ) : (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">{tr("सर्व पेमेंट जमा")}</span>
        )}
      </div>

      <form action={feeAction} className="mt-4 flex flex-wrap items-end gap-2">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[#071C2C]/60">{tr("मासिक फी (₹)")}</span>
          <input name="fee" type="number" step="0.01" min="0" defaultValue={fee} className={inp + " w-40"} />
        </label>
        <button disabled={feePending} className="h-11 rounded-lg bg-[#071C2C] px-4 text-sm font-bold text-white hover:bg-[#0EA5A0]">{tr("फी सेव्ह")}</button>
        {feeState.ok && <span className="text-sm font-bold text-[#0EA5A0]">{feeState.ok}</span>}
        {feeState.error && <span className="text-sm font-bold text-red-600">{feeState.error}</span>}
      </form>

      <form action={payAction} className="mt-5 grid gap-3 border-t border-[#071C2C]/8 pt-5 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block"><span className="mb-1 block text-xs font-semibold text-[#071C2C]/60">{tr("कोणत्या महिन्याचे")}</span>
          <input name="month" type="month" required value={month} onChange={(e) => setMonth(e.target.value)} className={inp} /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-[#071C2C]/60">{tr("रक्कम (₹)")}</span>
          <input name="amount" type="number" step="0.01" min="0.01" required key={`${month}-${due}`} defaultValue={due || ""} className={inp} /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-[#071C2C]/60">{tr("मिळाल्याची तारीख")}</span>
          <input name="paidOn" type="date" required defaultValue={today} className={inp} /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-[#071C2C]/60">{tr("पद्धत (UPI/रोख)")}</span>
          <input name="method" className={inp} /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-[#071C2C]/60">{tr("टीप")}</span>
          <input name="note" className={inp} /></label>
        <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-5">
          <button disabled={payPending} className="h-11 rounded-lg bg-[#0EA5A0] px-5 text-sm font-bold text-white hover:bg-[#071C2C]">{tr("पेमेंट नोंदवा")}</button>
          {payState.ok && <span className="text-sm font-bold text-[#0EA5A0]">{payState.ok}</span>}
          {payState.error && <span className="text-sm font-bold text-red-600">{payState.error}</span>}
        </div>
      </form>

      {payments.length > 0 && (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="text-xs font-bold text-[#071C2C]/55"><th className="py-2">{tr("महिना")}</th><th>{tr("रक्कम")}</th><th>{tr("तारीख")}</th><th>{tr("पद्धत")}</th><th>{tr("टीप")}</th><th /></tr></thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-[#071C2C]/8">
                  <td className="py-2 font-bold">{p.month}</td>
                  <td>{inr(p.amount)}{p.monthFee !== null && p.amount < p.monthFee && <span className="font-bold text-red-600"> / {inr(p.monthFee)}</span>}</td>
                  <td>{p.paidOn}</td>
                  <td>{p.method ?? "—"}</td>
                  <td className="max-w-[200px] truncate">{p.note ?? "—"}</td>
                  <td className="text-right">
                    <form action={deletePaymentAction.bind(null, p.id)}>
                      <button aria-label="Delete payment" className="grid size-9 place-items-center rounded-lg text-red-500 hover:bg-red-50"><Trash2 className="size-4" /></button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
