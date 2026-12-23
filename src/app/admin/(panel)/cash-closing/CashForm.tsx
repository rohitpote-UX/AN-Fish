"use client";

import { ToastOn, toast } from "@/components/admin/toast";

import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { closeCashAction, type CState } from "./actions";
import { STALE_PAGE } from "@/lib/stalePage";

const inp = "h-12 w-full rounded-xl border border-[#172B3A]/15 bg-white px-3.5 text-lg font-bold tabular-nums outline-none focus:border-[#0EA5A0] focus:ring-4 focus:ring-[#0EA5A0]/15";
const inr = (n: number) => `${n < 0 ? "−" : ""}₹${Math.abs(Math.round(n * 100) / 100).toLocaleString("en-IN")}`;

export function CashForm({ branchId, day, carried, cashNet, saved }: { branchId: number; day: string; /** cash the last count says should be in the drawer this morning (null = never closed before) */ carried: number | null; cashNet: number; saved: { counted: number; opening: number; note: string } | null }) {
  const [st, action, pending] = useActionState<CState, FormData>(async (p, f) => {
    const r = await closeCashAction(branchId, p, f);
    if (r.error === STALE_PAGE) toast(r.error, "error"); // the form below is replaced by today's, so tell them outside it
    return r;
  }, {});
  const [opening, setOpening] = useState(String(saved?.opening ?? Math.max(0, carried ?? 0)));
  const [counted, setCounted] = useState(saved ? String(saved.counted) : "");
  const expected = (Number(opening) || 0) + cashNet;
  const diff = (Number(counted) || 0) - expected;
  const gap = carried === null || opening === "" ? 0 : (Number(opening) || 0) - carried;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="day" value={day} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">सुरुवातीची रोख (सकाळी गल्ल्यात)</span><input name="opening" type="number" step="0.01" min="0" value={opening} onChange={(e) => setOpening(e.target.value)} className={inp} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">आता मोजलेली रोख (प्रत्यक्ष)</span><input name="counted" type="number" step="0.01" min="0" required value={counted} onChange={(e) => setCounted(e.target.value)} placeholder="गल्ला मोजून टाका" className={inp} /></label>
      </div>
      {Math.abs(gap) >= 0.005 && (
        <p role="alert" className={`rounded-xl px-4 py-3 text-sm font-bold ${gap < 0 ? "bg-[#DC5252]/10 text-[#DC5252]" : "bg-amber-50 text-amber-800"}`}>
          मागील मोजणीनुसार सकाळी {inr(carried ?? 0)} असायला हवे होते — {inr(Math.abs(gap))} {gap < 0 ? "कमी" : "जास्त"} आहेत. कारण टीपमध्ये लिहा. हा फरक हिशोबात वेगळा दिसेल.
        </p>
      )}
      <label className="block"><span className="mb-1.5 block text-sm font-semibold">टीप (ऐच्छिक)</span><input name="note" defaultValue={saved?.note ?? ""} maxLength={200} className={inp + " text-base font-normal"} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-[#F5F7FA] p-4"><p className="text-xs font-semibold text-[#7A8794]">पुस्तकानुसार रोख असायला हवी</p><p className="mt-1 text-3xl font-extrabold tabular-nums">{inr(expected)}</p></div>
        <div className={`rounded-2xl p-4 ${counted === "" ? "bg-[#F5F7FA]" : Math.abs(diff) < 0.005 ? "bg-emerald-50" : diff < 0 ? "bg-red-50" : "bg-amber-50"}`}>
          <p className="text-xs font-semibold text-[#7A8794]">तफावत (मोजलेली − असायला हवी)</p>
          <p className={`mt-1 text-3xl font-extrabold tabular-nums ${counted === "" ? "text-[#7A8794]" : Math.abs(diff) < 0.005 ? "text-[#16A36A]" : diff < 0 ? "text-[#DC5252]" : "text-amber-700"}`}>{counted === "" ? "—" : Math.abs(diff) < 0.005 ? "बरोबर ✓" : inr(diff)}</p>
          {counted !== "" && Math.abs(diff) >= 0.005 && <p className="text-xs font-semibold text-[#7A8794]">{diff < 0 ? "रोख कमी आहे" : "रोख जास्त आहे"}</p>}
        </div>
      </div>
      {st.error && <p role="alert" className="rounded-xl bg-[#DC5252]/10 px-4 py-3 text-sm font-bold text-[#DC5252]">{st.error}</p>}
      <ToastOn st={st} />{st.ok && <p className="rounded-xl bg-[#16A36A]/10 px-4 py-3 text-sm font-bold text-[#16A36A]">{st.ok}</p>}
      <button disabled={pending} className="flex h-14 items-center gap-2 rounded-2xl bg-[#071D2B] px-8 text-lg font-extrabold text-white hover:bg-[#0EA5A0] disabled:opacity-70">
        {pending && <Loader2 className="size-5 animate-spin" />} {saved ? "रोख पुन्हा सेव्ह करा" : "आजची रोख बंद करा"}
      </button>
    </form>
  );
}
