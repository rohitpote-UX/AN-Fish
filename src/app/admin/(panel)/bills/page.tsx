import { getTr } from "@/lib/adminLang";
import Link from "next/link";
import { Banknote, Clock, IndianRupee, Receipt, Smartphone } from "lucide-react";
import { adminHref, requireAnySession, todayIST } from "@/lib/adminAuth";
import { loadBills } from "@/lib/pos";
import { DEFAULT_SETTINGS, getBranchSettings, type BranchSettings } from "@/lib/branchSettings";
import { fmtInr } from "@/lib/dateRange";
import { BillsList } from "./BillsList";
import { AutoRefresh } from "../AutoRefresh";
import { db } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export default async function BillsPage({ searchParams }: { searchParams: Promise<{ day?: string; branch?: string }> }) {
  const tr = await getTr();
  const s = await requireAnySession();
  const sp = await searchParams;
  const isCounter = s.role === "counter";
  const isHead = s.role === "abnexa" || s.role === "super_admin";
  const today = todayIST();
  // A counter login only ever sees its own branch and today's bills.
  const day = isCounter ? today : /^\d{4}-\d{2}-\d{2}$/.test(sp.day ?? "") ? sp.day! : today;
  const branchFilter = isHead && /^\d+$/.test(sp.branch ?? "") ? Number(sp.branch) : null;
  const branchId = isHead ? branchFilter : s.branchId ?? 0;
  const bills = await loadBills(branchId, day);
  const settings: Record<number, BranchSettings> = { 0: DEFAULT_SETTINGS };
  for (const id of new Set(bills.map((b) => b.branchId))) settings[id] = await getBranchSettings(id);

  const live = bills.filter((b) => !b.isVoid);
  const sum = (m?: string) => live.filter((b) => !m || b.mode === m).reduce((a, b) => a + b.total, 0);
  const cashT = live.reduce((a, b) => a + b.cash, 0), upiT = live.reduce((a, b) => a + b.upi + b.other, 0);
  const base = await adminHref("/bills");
  const [branches] = isHead ? await db().query<RowDataPacket[]>("SELECT id, name FROM branches ORDER BY id") : [[] as RowDataPacket[]];
  const unpaidT = sum("unpaid");
  const stat = (Icon: typeof Receipt, label: string, value: string, tone: string, sub?: string, hot = false) => (
    <div className={`flex items-center gap-3 rounded-2xl p-4 shadow-sm ring-1 ${hot ? "bg-amber-50 ring-amber-300" : "bg-white ring-[#172B3A]/8"}`}>
      <span className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: `${tone}1A`, color: tone }}><Icon className="size-5" /></span>
      <div className="min-w-0"><p className="text-xs font-semibold text-[#7A8794]">{label}</p><p className={`text-xl font-extrabold tabular-nums ${hot ? "text-amber-800" : ""}`}>{value}</p>{sub && <p className="truncate text-[11px] font-semibold text-[#7A8794]">{sub}</p>}</div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AutoRefresh seconds={30} />
      <div className="space-y-5 print:hidden">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{isCounter ? tr("आजची बिले") : tr("बिले")}</h1>
          <p className="text-sm text-[#7A8794]">{day.split("-").reverse().join("/")}{" "}{tr("· काउंटरवर बनवलेली बिले. जुने बिल पुन्हा प्रिंट करता येते.")}</p>
        </div>
        {!isCounter && (
          <form action={base} className="flex items-center gap-2">
            {branchFilter && <input type="hidden" name="branch" value={branchFilter} />}
            <input type="date" name="day" defaultValue={day} max={today} className="h-11 rounded-xl border border-[#172B3A]/15 bg-white px-3 font-semibold" />
            <button className="h-11 rounded-xl bg-[#071D2B] px-4 text-sm font-bold text-white">{tr("पहा")}</button>
          </form>
        )}
      </div>
      {isHead && (
        <div className="flex flex-wrap gap-2">
          <Link href={`${base}?day=${day}`} className={`rounded-full px-3.5 py-2 text-sm font-bold ${!branchFilter ? "bg-[#071D2B] text-white" : "bg-white ring-1 ring-[#172B3A]/12"}`}>{tr("सर्व शाखा")}</Link>
          {branches.map((b) => <Link key={b.id} href={`${base}?day=${day}&branch=${b.id}`} className={`rounded-full px-3.5 py-2 text-sm font-bold ${branchFilter === b.id ? "bg-[#071D2B] text-white" : "bg-white ring-1 ring-[#172B3A]/12"}`}>{tr(String(b.name).replace(/^ए एन फिश वर्ल्ड\s*—\s*/, ""))}</Link>)}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        {stat(Receipt, tr("बिले"), String(live.length), "#071D2B", bills.length > live.length ? tr("{0} रद्द", bills.length - live.length) : undefined)}
        {stat(IndianRupee, tr("एकूण विक्री"), fmtInr(sum()), "#0EA5A0")}
        {stat(Banknote, tr("रोख"), fmtInr(cashT), "#16A36A")}
        {stat(Smartphone, tr("UPI / इतर"), fmtInr(upiT), "#3B82C4")}
        {stat(Clock, tr("पैसे बाकी"), fmtInr(unpaidT), "#D97706", unpaidT > 0 ? tr("{0} बिले", live.filter((x) => !x.paid).length) : tr("सर्व पैसे मिळाले"), unpaidT > 0)}
      </div>
      </div>
      <BillsList bills={bills} settings={settings} canVoid={!isCounter} showBranch={isHead && !branchFilter} canCollect={!isHead} />
    </div>
  );
}
