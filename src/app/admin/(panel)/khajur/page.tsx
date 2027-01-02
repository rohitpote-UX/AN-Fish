import { getTr } from "@/lib/adminLang";
import Link from "next/link";
import { after } from "next/server";
import type { RowDataPacket } from "mysql2";
import { ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { adminHref, requireSuper } from "@/lib/adminAuth";
import { PRESETS, fmtInr, parseRange } from "@/lib/dateRange";
import { K_STATUS, type KhajurStatus } from "@/lib/khajurShared";
import { getKhajurSettings } from "@/lib/khajur";
import { sfxOn, sfxTest } from "@/lib/shadowfax";
import { syncStale } from "@/lib/khajurCourier";
import { bucketSql, type Bucket } from "@/lib/khajurQueue";
import { ensureKhajurColumns } from "@/lib/khajurColumns";
import { trackLink } from "@/lib/trackKey";
import { AutoRefresh } from "../AutoRefresh";
import { KhajurOrderList, type KOrder } from "./KhajurClient";

/** Lists by what has to be done, not by technical status. */
const TABS: { id: Bucket | "open" | "all"; label: string; help?: string }[] = [
  { id: "open", label: "चालू ऑर्डर्स" },
  { id: "pay", label: "पेमेंट बाकी", help: "पैसे खात्यात आले की «पैसे मिळाले, पार्सल पाठवा» दाबा." },
  { id: "send", label: "पाठवायच्या", help: "पैसे मिळालेल्या ऑर्डर्स: पॅक करा, लेबल लावा आणि पाठवा." },
  { id: "way", label: "वाटेत" },
  { id: "problem", label: "अडचण", help: "पार्सल पोहोचवण्यात अडचण आली आहे. ग्राहकाला फोन करा." },
  { id: "late", label: "जुन्या, पेमेंट नाही", help: "24 तासांत पेमेंट न आलेल्या ऑर्डर्स. या आपोआप रद्द होत नाहीत आणि त्यांचा स्टॉक राखून ठेवलेला असतो. नको असेल तर रद्द करा, स्टॉक परत येईल." },
  { id: "delivered", label: "पोहोचल्या" },
  { id: "cancelled", label: "रद्द" },
  { id: "all", label: "सर्व" },
];
const IST = "DATE(CONVERT_TZ(o.created_at, @@session.time_zone, '+05:30'))";

/** Head office: every online khajur (dates) home-delivery order. */
export default async function KhajurOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const tr = await getTr();
  await requireSuper();
  const sp = await searchParams;
  after(syncStale);
  const courier = { on: sfxOn(), test: sfxTest() };
  const tab = TABS.find((t) => t.id === sp.s) ?? TABS[0];
  const range = parseRange(sp, "30d");
  // open orders are shown whatever their date, so nothing is forgotten; finished ones by date range
  const dated = ["delivered", "cancelled", "all"].includes(tab.id);
  const bucket = bucketSql(await ensureKhajurColumns());
  const where = tab.id === "all" ? "1=1" : tab.id === "open" ? `(${bucket}) IN ('pay','send','way','problem')` : `(${bucket}) = '${tab.id}'`;
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT o.*, DATE_FORMAT(CONVERT_TZ(o.created_at, @@session.time_zone, '+05:30'), '%d/%m %H:%i') AS at FROM khajur_orders o
     WHERE ${where}${dated ? ` AND ${IST} BETWEEN ? AND ?` : ""} ORDER BY o.id DESC LIMIT 300`, dated ? [range.from, range.to] : []);
  const ids = rows.map((r) => r.id);
  const [items] = ids.length ? await db().query<RowDataPacket[]>("SELECT order_id, name, unit_label, qty, amount FROM khajur_order_items WHERE order_id IN (?) ORDER BY id", [ids]) : [[] as RowDataPacket[]];
  const [counts] = await db().query<RowDataPacket[]>(`SELECT ${bucket} AS b, COUNT(*) n FROM khajur_orders o GROUP BY b`);
  const n = (st: string) => Number(counts.find((c) => c.b === st)?.n ?? 0);
  const cnt: Record<string, number> = { open: n("pay") + n("send") + n("way") + n("problem"), pay: n("pay"), send: n("send"), way: n("way"), problem: n("problem"), late: n("late") };
  const orders: KOrder[] = rows.map((r) => ({
    id: Number(r.id), at: String(r.at), name: String(r.customer_name), phone: String(r.customer_phone), pincode: r.pincode ?? null, city: r.city ?? null,
    awb: r.sfx_awb && !(Number(r.sfx_test) === 1 && !courier.test) ? String(r.sfx_awb) : null, sfxStatus: r.sfx_status ?? null, sfxText: r.sfx_text ?? null, trackUrl: r.sfx_track_url ?? null, link: trackLink(Number(r.id), String(r.customer_phone)), address: String(r.address), area: r.area ?? null, note: r.note ?? null,
    subtotal: Number(r.subtotal), delivery: Number(r.delivery_charge), total: Number(r.total), status: r.status as KhajurStatus, payMode: String(r.payment_mode),
    paid: Number(r.paid_amount), cancelReason: r.cancel_reason ?? null,
    items: items.filter((i) => i.order_id === r.id).map((i) => ({ name: String(i.name), unit: String(i.unit_label), qty: Number(i.qty), amount: Number(i.amount) })),
  }));
  const { upiId, upiName } = await getKhajurSettings();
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
            {tr(t.label)}{cnt[t.id] !== undefined && <span className={`rounded-full px-1.5 text-xs ${tab.id === t.id ? "bg-white/20" : t.id === "problem" && cnt.problem ? "bg-red-600 text-white" : t.id === "pay" && cnt.pay ? "bg-amber-500 text-white" : t.id === "send" && cnt.send ? "bg-sky-500 text-white" : "bg-[#172B3A]/6"}`}>{cnt[t.id]}</span>}
          </Link>
        ))}
      </div>
      {dated && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#172B3A]/8">
          {PRESETS.map((p) => <Link key={p.id} href={q({ range: p.id })} className={chip(range.preset === p.id)}>{tr(p.label)}</Link>)}
          <span className="ml-auto text-sm font-semibold text-[#7A8794]">{orders.length}{" "}{tr("ऑर्डर्स ·")}{" "}{fmtInr(live.reduce((a, o) => a + o.total, 0))}</span>
        </div>
      )}

      {tab.help && <p className="rounded-2xl bg-[#FBF6EE] px-4 py-3 text-sm font-semibold text-[#5B3A1E]">{tr(tab.help)}</p>}
      {/* stays mounted when the list empties, so the result of the last press is not lost */}
      <KhajurOrderList orders={orders} upi={{ upiId, upiName }} courier={courier} />
      <p className="text-xs text-[#7A8794]">{tr("स्थिती:")}{" "}{Object.values(K_STATUS).map((s) => tr(s.t)).join(" → ")}{tr(". प्रत्येक पायरीवर ग्राहकाला WhatsApp संदेश पाठवता येतो.")}</p>
    </div>
  );
}
