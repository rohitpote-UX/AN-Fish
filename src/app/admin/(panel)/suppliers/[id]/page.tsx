import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { adminHref, requireSession } from "@/lib/adminAuth";
import { fmtInr } from "@/lib/dateRange";
import { HAS_OPENING_VOUCHER } from "@/lib/suppliers";
import { PaySupplierForm } from "../SupplierForms";

export default async function SupplierStatement({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSession();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [sr] = await db().query<RowDataPacket[]>(`SELECT s.*, IF(${HAS_OPENING_VOUCHER}, 0, s.opening_balance) AS opening FROM suppliers s WHERE s.id=?`, [id]);
  const sup = sr[0];
  if (!sup) notFound();
  // A manager only sees this supplier's dealings with their own branch.
  const scoped = s.role === "branch_admin";
  const [pur] = await db().query<RowDataPacket[]>(
    `SELECT p.id, p.day, p.total, IF(p.payment_mode='credit', 0, p.paid) AS paid, p.payment_mode, b.name AS branch FROM purchases p JOIN branches b ON b.id=p.branch_id WHERE p.supplier_id=? AND p.status='received'${scoped ? " AND p.branch_id=?" : ""} ORDER BY p.id DESC`, scoped ? [id, s.branchId ?? 0] : [id]);
  const [pay] = await db().query<RowDataPacket[]>(`SELECT id, day, amount, payment_mode, note FROM supplier_payments WHERE supplier_id=?${scoped ? " AND branch_id=?" : ""} ORDER BY id DESC`, scoped ? [id, s.branchId ?? 0] : [id]);
  // entries made by hand in «हिशोब वह्या» that name this supplier (+ = we owe more, − = paid)
  const [vou] = await db().query<RowDataPacket[]>(
    `SELECT v.id, v.day, v.narration, SUM(l.credit - l.debit) AS amount FROM acc_voucher_lines l JOIN acc_vouchers v ON v.id=l.voucher_id
     WHERE v.is_deleted=0 AND l.account=?${scoped ? " AND v.branch_id=?" : ""} GROUP BY v.id ORDER BY v.day DESC, v.id DESC`, scoped ? [`supplier:${id}`, s.branchId ?? 0] : [`supplier:${id}`]);
  // The opening balance belongs to the company, not to one branch.
  const opening = scoped ? 0 : Number(sup.opening);
  const owed = opening + vou.reduce((a, r) => a + Number(r.amount), 0) + pur.reduce((a, r) => a + Number(r.total) - Number(r.paid), 0) - pay.reduce((a, r) => a + Number(r.amount), 0);
  const MODE: Record<string, string> = { cash: "रोख", upi: "UPI", bank: "बँक", credit: "उधार", other: "इतर" };
  const short = (n: string) => String(n).replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "");
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link href={await adminHref("/suppliers")} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0EA5A0]"><ArrowLeft className="size-4" /> सर्व पुरवठादार</Link>
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[#172B3A]/8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="text-2xl font-extrabold">{sup.name}</h1><p className="text-sm text-[#7A8794]">{[sup.supplier_type, sup.phone, sup.address].filter(Boolean).join(" · ") || "—"}</p></div>
          <div className="text-right"><p className="text-xs font-semibold text-[#7A8794]">आपण देणे बाकी</p><p className={`text-3xl font-extrabold tabular-nums ${owed > 0 ? "text-[#DC5252]" : "text-[#16A36A]"}`}>{fmtInr(owed)}</p></div>
        </div>
        {opening > 0 && <p className="mt-2 text-xs text-[#7A8794]">यात आधीची बाकी {fmtInr(opening)} समाविष्ट.</p>}
        <div className="mt-5 border-t border-[#172B3A]/8 pt-5"><PaySupplierForm supplierId={id} /></div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 [&>*]:min-w-0">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
          <h2 className="mb-3 font-extrabold">खरेदी</h2>
          {pur.length === 0 ? <p className="text-sm text-[#7A8794]">नाही.</p> : <ul className="divide-y divide-[#172B3A]/8">{pur.map((r) => (
            <li key={r.id} className="flex items-center justify-between py-2.5 text-sm"><span><b>#{r.id}</b> · {String(r.day).slice(0, 10)}<span className="block text-xs text-[#7A8794]">{short(r.branch)} · {MODE[r.payment_mode]}</span></span><span className="text-right"><b className="tabular-nums">{fmtInr(Number(r.total))}</b>{Number(r.total) - Number(r.paid) > 0 && <span className="block text-xs font-bold text-[#DC5252]">बाकी {fmtInr(Number(r.total) - Number(r.paid))}</span>}</span></li>
          ))}</ul>}
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
          <h2 className="mb-3 font-extrabold">दिलेले पेमेंट</h2>
          {pay.length === 0 ? <p className="text-sm text-[#7A8794]">नाही.</p> : <ul className="divide-y divide-[#172B3A]/8">{pay.map((r) => (
            <li key={r.id} className="flex items-center justify-between py-2.5 text-sm"><span>{String(r.day).slice(0, 10)} · {MODE[r.payment_mode]}<span className="block text-xs text-[#7A8794]">{r.note ?? ""}</span></span><b className="tabular-nums text-[#16A36A]">{fmtInr(Number(r.amount))}</b></li>
          ))}</ul>}
        </section>
        {vou.length > 0 && (
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8 md:col-span-2">
            <h2 className="mb-3 font-extrabold">हिशोब वह्यांतील नोंदी</h2>
            <ul className="divide-y divide-[#172B3A]/8">{vou.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span>{String(r.day).slice(0, 10)}<span className="block text-xs text-[#7A8794]">{r.narration ?? ""}</span></span><b className={`tabular-nums ${Number(r.amount) > 0 ? "text-[#DC5252]" : "text-[#16A36A]"}`}>{Number(r.amount) > 0 ? "देणे +" : "दिले "}{fmtInr(Math.abs(Number(r.amount)))}</b></li>
            ))}</ul>
          </section>
        )}
      </div>
    </div>
  );
}
