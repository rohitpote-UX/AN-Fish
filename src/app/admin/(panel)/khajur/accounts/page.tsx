import { getTr } from "@/lib/adminLang";
import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { adminHref, requireSuper } from "@/lib/adminAuth";
import { PRESETS, fmtInr, parseRange } from "@/lib/dateRange";

const IST = "DATE(CONVERT_TZ(o.created_at, @@session.time_zone, '+05:30'))";

/** Khajur accounts, kept apart from the fish business: orders, sales, money received and still to collect. */
export default async function KhajurAccountsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const tr = await getTr();
  await requireSuper();
  const sp = await searchParams;
  const range = parseRange(sp, "month");
  const [t] = await db().query<RowDataPacket[]>(
    `SELECT COUNT(*) AS orders,
       SUM(o.status='delivered') AS delivered, SUM(o.status='cancelled') AS cancelled, SUM(o.status IN ('new','confirmed','out_for_delivery')) AS open,
       COALESCE(SUM(CASE WHEN o.status='delivered' THEN o.total END),0) AS sales,
       COALESCE(SUM(CASE WHEN o.status<>'cancelled' THEN o.paid_amount END),0) AS received,
       COALESCE(SUM(CASE WHEN o.status='delivered' THEN o.total - o.paid_amount END),0) AS due_delivered,
       COALESCE(SUM(CASE WHEN o.status IN ('new','confirmed','out_for_delivery') THEN o.total END),0) AS pipeline,
       COALESCE(SUM(CASE WHEN o.status='delivered' THEN o.delivery_charge END),0) AS delivery_fees,
       COALESCE(SUM(CASE WHEN o.status<>'cancelled' AND o.payment_mode='upi' THEN o.paid_amount END),0) AS upi
     FROM khajur_orders o WHERE ${IST} BETWEEN ? AND ?`, [range.from, range.to]);
  const x = t[0];
  const [byProduct] = await db().query<RowDataPacket[]>(
    `SELECT i.name, i.unit_label, SUM(i.qty) AS qty, SUM(i.amount) AS amount FROM khajur_order_items i JOIN khajur_orders o ON o.id=i.order_id
     WHERE o.status='delivered' AND ${IST} BETWEEN ? AND ? GROUP BY i.product_id, i.name, i.unit_label ORDER BY amount DESC`, [range.from, range.to]);
  const [byDay] = await db().query<RowDataPacket[]>(
    `SELECT DATE_FORMAT(${IST}, '%Y-%m-%d') AS d, COUNT(*) AS n, COALESCE(SUM(CASE WHEN o.status='delivered' THEN o.total END),0) AS sales,
       COALESCE(SUM(CASE WHEN o.status<>'cancelled' THEN o.paid_amount END),0) AS received, SUM(o.status='cancelled') AS cancelled
     FROM khajur_orders o WHERE ${IST} BETWEEN ? AND ? GROUP BY d ORDER BY d DESC`, [range.from, range.to]);
  const base = await adminHref("/khajur/accounts");
  const reports = await adminHref("/reports");
  const chip = (on: boolean) => `whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-bold ${on ? "bg-[#3B2414] text-white" : "bg-white ring-1 ring-[#172B3A]/12 hover:ring-[#B7791F]"}`;
  const n = (v: unknown) => Number(v ?? 0);
  const card = (label: string, value: string, sub: string, tone = "") => (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#172B3A]/8"><p className="text-xs font-semibold text-[#7A8794]">{label}</p><p className={`mt-1 text-2xl font-extrabold tabular-nums ${tone}`}>{value}</p><p className="text-xs text-[#7A8794]">{sub}</p></div>
  );
  const maxAmt = Math.max(1, ...byProduct.map((p) => n(p.amount)));

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">{tr("🌴 खजूर हिशोब")}</h1><p className="text-sm text-[#7A8794]">{tr("खजूर व्यवसायाचा वेगळा हिशोब — मासळीच्या विक्रीत मिसळत नाही.")}{" "}{range.from.split("-").reverse().join("/")}{" "}{tr("ते")}{" "}{range.to.split("-").reverse().join("/")}</p></div>
        <Link href={`${reports}?type=khajur&range=${range.preset === "custom" ? "month" : range.preset}`} className="flex h-11 items-center rounded-xl border border-[#3B2414]/30 px-4 text-sm font-bold text-[#3B2414] hover:bg-[#3B2414] hover:text-white">{tr("Excel / PDF रिपोर्ट →")}</Link>
      </div>
      <div className="flex flex-wrap gap-2">{PRESETS.map((p) => <Link key={p.id} href={`${base}?range=${p.id}`} className={chip(range.preset === p.id)}>{tr(p.label)}</Link>)}</div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {card(tr("विक्री (पोहोचलेल्या ऑर्डर्स)"), fmtInr(n(x.sales)), tr("{0} ऑर्डर्स · डिलिव्हरी चार्ज {1}", n(x.delivered), fmtInr(n(x.delivery_fees))), "text-[#3B2414]")}
        {card(tr("मिळालेले पैसे"), fmtInr(n(x.received)), tr("UPI {0} · रोख {1}", fmtInr(n(x.upi)), fmtInr(n(x.received) - n(x.upi))), "text-emerald-700")}
        {card(tr("पोहोचले पण पैसे बाकी"), fmtInr(n(x.due_delivered)), tr("वसुली करायची"), n(x.due_delivered) > 0 ? "text-red-600" : "")}
        {card(tr("चालू ऑर्डर्स"), fmtInr(n(x.pipeline)), tr("{0} ऑर्डर्स · {1} रद्द", n(x.open), n(x.cancelled)), "text-amber-700")}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
          <h2 className="mb-3 text-lg font-bold">{tr("खजूरनिहाय विक्री")}</h2>
          {byProduct.length === 0 ? <p className="py-8 text-center text-[#7A8794]">{tr("या काळात पोहोचलेली ऑर्डर नाही.")}</p> : (
            <ul className="space-y-3">{byProduct.map((p, i) => (
              <li key={i}>
                <div className="flex justify-between text-sm"><span className="font-bold">{tr(p.name)} <span className="font-normal text-[#7A8794]">({tr(p.unit_label)}) × {n(p.qty)}</span></span><span className="font-extrabold tabular-nums">{fmtInr(n(p.amount))}</span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#B7791F]/10"><div className="h-full rounded-full bg-[#B7791F]" style={{ width: `${(n(p.amount) / maxAmt) * 100}%` }} /></div>
              </li>))}</ul>
          )}
        </section>
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8">
          <h2 className="px-5 pt-5 text-lg font-bold">{tr("दिवसनिहाय")}</h2>
          {byDay.length === 0 ? <p className="p-8 text-center text-[#7A8794]">{tr("ऑर्डर नाही.")}</p> : (
            <table className="mt-3 w-full text-sm">
              <thead><tr className="bg-[#F5F7FA] text-xs font-semibold text-[#7A8794]"><th className="px-5 py-2.5 text-left">{tr("तारीख")}</th><th className="px-3 text-right">{tr("ऑर्डर्स")}</th><th className="px-3 text-right">{tr("विक्री")}</th><th className="px-5 text-right">{tr("मिळाले")}</th></tr></thead>
              <tbody>{byDay.map((d) => (
                <tr key={d.d} className="border-t border-[#172B3A]/6"><td className="px-5 py-2.5 font-bold">{String(d.d).split("-").reverse().join("/")}</td><td className="px-3 text-right tabular-nums">{n(d.n)}{n(d.cancelled) > 0 && <span className="text-xs text-red-600"> ({n(d.cancelled)}{" "}{tr("रद्द)")}</span>}</td><td className="px-3 text-right font-bold tabular-nums">{fmtInr(n(d.sales))}</td><td className="px-5 text-right tabular-nums text-emerald-700">{fmtInr(n(d.received))}</td></tr>
              ))}</tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
