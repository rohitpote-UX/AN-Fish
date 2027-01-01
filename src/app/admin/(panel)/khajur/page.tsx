import { getTr } from "@/lib/adminLang";
import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { adminHref, requireSuper } from "@/lib/adminAuth";
import { PRESETS, fmtInr, parseRange } from "@/lib/dateRange";
import { K_STATUS, type KhajurStatus } from "@/lib/khajurShared";
import { AutoRefresh } from "../AutoRefresh";
import { KhajurOrderCard, type KOrder } from "./KhajurClient";

const TABS: { id: string; label: string; where: string }[] = [
  { id: "open", label: "चालू ऑर्डर्स", where: "o.status IN ('new','confirmed','out_for_delivery')" },
  { id: "new", label: "नवीन", where: "o.status='new'" },
  { id: "confirmed", label: "कन्फर्म", where: "o.status='confirmed'" },
  { id: "out_for_delivery", label: "डिलिव्हरीसाठी", where: "o.status='out_for_delivery'" },
  { id: "delivered", label: "पोहोचल्या", where: "o.status='delivered'" },
  { id: "cancelled", label: "रद्द", where: "o.status='cancelled'" },
  { id: "all", label: "सर्व", where: "1=1" },
];
const IST = "DATE(CONVERT_TZ(o.created_at, @@session.time_zone, '+05:30'))";

/** Head office: every online khajur (dates) home-delivery order. */
export default async function KhajurOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const tr = await getTr();
  await requireSuper();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === sp.s) ?? TABS[0];
  const range = parseRange(sp, "30d");
  // open orders are shown whatever their date, so nothing is forgotten; finished ones by date range
  const dated = !["open", "new", "confirmed", "out_for_delivery"].includes(tab.id);
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT o.*, DATE_FORMAT(CONVERT_TZ(o.created_at, @@session.time_zone, '+05:30'), '%d/%m %H:%i') AS at FROM khajur_orders o
     WHERE ${tab.where}${dated ? ` AND ${IST} BETWEEN ? AND ?` : ""} ORDER BY o.id DESC LIMIT 300`, dated ? [range.from, range.to] : []);
  const ids = rows.map((r) => r.id);
  const [items] = ids.length ? await db().query<RowDataPacket[]>("SELECT order_id, name, unit_label, qty, amount FROM khajur_order_items WHERE order_id IN (?) ORDER BY id", [ids]) : [[] as RowDataPacket[]];
  const [counts] = await db().query<RowDataPacket[]>("SELECT status, COUNT(*) n FROM khajur_orders GROUP BY status");
  const n = (st: string) => Number(counts.find((c) => c.status === st)?.n ?? 0);
  const cnt: Record<string, number> = { open: n("new") + n("confirmed") + n("out_for_delivery"), new: n("new"), confirmed: n("confirmed"), out_for_delivery: n("out_for_delivery") };
  const orders: KOrder[] = rows.map((r) => ({
    id: Number(r.id), at: String(r.at), name: String(r.customer_name), phone: String(r.customer_phone), address: String(r.address), area: r.area ?? null, note: r.note ?? null,
    subtotal: Number(r.subtotal), delivery: Number(r.delivery_charge), total: Number(r.total), status: r.status as KhajurStatus, payMode: String(r.payment_mode),
    paid: Number(r.paid_amount), cancelReason: r.cancel_reason ?? null,
    items: items.filter((i) => i.order_id === r.id).map((i) => ({ name: String(i.name), unit: String(i.unit_label), qty: Number(i.qty), amount: Number(i.amount) })),
  }));
  const base = await adminHref("/khajur");
  const q = (o: Record<string, string>) => `${base}?${new URLSearchParams({ s: tab.id, ...(range.preset === "custom" ? { from: range.from, to: range.to } : { range: range.preset }), ...o })}`;
  const chip = (on: boolean) => `whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-bold ${on ? "bg-[#3B2414] text-white" : "bg-white ring-1 ring-[#172B3A]/12 hover:ring-[#B7791F]"}`;
  const live = orders.filter((o) => o.status !== "cancelled");

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AutoRefresh seconds={30} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{tr("🌴 खजूर ऑर्डर्स")}</h1>
          <p className="text-sm text-[#7A8794]">{tr("वेबसाइटवरून आलेल्या सर्व खजूर ऑनलाइन ऑर्डर्स — घरपोच डिलिव्हरी. नवीन ऑर्डर आपोआप दिसते.")}</p>
        </div>
        <a href="/mr/khajur" target="_blank" className="flex h-11 items-center gap-2 rounded-xl border border-[#3B2414]/30 px-4 text-sm font-bold text-[#3B2414] hover:bg-[#3B2414] hover:text-white">{tr("वेबसाइटवरचे खजूर पेज")}{" "}<ExternalLink className="size-4" /></a>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.id} href={q({ s: t.id })} className={`${chip(tab.id === t.id)} flex items-center gap-1.5`}>
            {tr(t.label)}{cnt[t.id] !== undefined && <span className={`rounded-full px-1.5 text-xs ${tab.id === t.id ? "bg-white/20" : t.id === "new" && cnt.new ? "bg-sky-500 text-white" : "bg-[#172B3A]/6"}`}>{cnt[t.id]}</span>}
          </Link>
        ))}
      </div>
      {dated && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#172B3A]/8">
          {PRESETS.map((p) => <Link key={p.id} href={q({ range: p.id })} className={chip(range.preset === p.id)}>{tr(p.label)}</Link>)}
          <span className="ml-auto text-sm font-semibold text-[#7A8794]">{orders.length}{" "}{tr("ऑर्डर्स ·")}{" "}{fmtInr(live.reduce((a, o) => a + o.total, 0))}</span>
        </div>
      )}

      {orders.length === 0 ? <p className="rounded-2xl bg-white p-12 text-center text-[#7A8794] shadow-sm ring-1 ring-[#172B3A]/8">{tr("या यादीत ऑर्डर नाही.")}</p> : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">{orders.map((o) => <KhajurOrderCard key={o.id} o={o} />)}</ul>
      )}
      <p className="text-xs text-[#7A8794]">{tr("स्थिती:")}{" "}{Object.values(K_STATUS).map((s) => tr(s.t)).join(" → ")}{tr(". प्रत्येक पायरीवर ग्राहकाला WhatsApp संदेश पाठवता येतो.")}</p>
    </div>
  );
}
