import { getTr } from "@/lib/adminLang";
import Link from "next/link";
import { ChevronRight, Plus, Store } from "lucide-react";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { adminHref, requireSession, todayIST } from "@/lib/adminAuth";
import { loadStock } from "@/lib/stock";
import { duesOf, monthIST } from "@/lib/billing";
import { StockEditor } from "./StockEditor";
import { HeadDashboard, BranchStrip } from "./Dashboard";
import { LowStockAlert } from "./LowStockAlert";
import { TodayTasks } from "./TodayTasks";
import { showFishOrders } from "@/lib/siteSettings";
import { OrdersSwitch } from "./orders/OrdersSwitch";
import { shortBranch } from "@/lib/branchName";

export default async function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const tr = await getTr();
  const s = await requireSession();

  // Branch admin: straight to their own stock screen.
  if (s.role === "branch_admin" && s.branchId) {
    const [b] = await db().query<RowDataPacket[]>("SELECT name, address FROM branches WHERE id=?", [s.branchId]);
    const sheet = await loadStock(s.branchId);
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold">{tr(shortBranch(b[0]?.name))}</h1>
          <p className="text-sm text-[#071C2C]/60">{b[0]?.address}</p>
        </div>
        <TodayTasks branchId={s.branchId} />
        <LowStockAlert branchId={s.branchId} />
        <BranchStrip branchId={s.branchId} />
        <div id="stock" className="scroll-mt-20"><StockEditor branchId={s.branchId} {...sheet} /></div>
      </div>
    );
  }

  // Abnexa: registered branches + monthly payment overview.
  if (s.role === "abnexa") {
    const [bs] = await db().query<RowDataPacket[]>("SELECT id, name, is_active, monthly_fee, created_at FROM branches ORDER BY id");
    const [ps] = await db().query<RowDataPacket[]>("SELECT branch_id, month, amount, month_fee FROM branch_payments");
    const cur = monthIST();
    const rows = bs.map((b) => {
      const fee = Number(b.monthly_fee);
      const dues = duesOf(fee, new Date(b.created_at), ps.filter((p) => p.branch_id === b.id).map((p) => ({ month: String(p.month), amount: Number(p.amount), monthFee: p.month_fee === null ? null : Number(p.month_fee) })));
      return { id: b.id as number, name: b.name as string, is_active: !!b.is_active, fee, dues, dueNow: dues.find((d) => d.month === cur)?.due ?? 0 };
    });
    const active = rows.filter((r) => r.is_active);
    const expected = active.reduce((a, r) => a + r.fee, 0);
    const received = ps.filter((p) => p.month === cur).reduce((a, p) => a + Number(p.amount), 0);
    const totalDue = rows.reduce((a, r) => a + r.dues.reduce((x, d) => x + d.due, 0), 0);
    const stat = (label: string, value: string, tone = "") => (
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#071C2C]/10">
        <p className="text-xs font-bold text-[#071C2C]/55">{label}</p>
        <p className={`mt-1 text-2xl font-extrabold tabular-nums ${tone}`}>{value}</p>
      </div>
    );
    const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">{tr("Abnexa डॅशबोर्ड")}</h1>
            <p className="text-sm text-[#071C2C]/60">{tr("नोंदणीकृत शाखा आणि मासिक पेमेंट ·")}{" "}{cur}</p>
          </div>
          <Link href={await adminHref("/branches/new")} className="flex h-12 items-center gap-2 rounded-xl bg-[#0EA5A0] px-5 font-bold text-white hover:bg-[#071C2C]">
            <Plus className="size-5" />{" "}{tr("नवीन शाखा")}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {stat(tr("एकूण शाखा"), String(rows.length))}
          {stat(tr("सुरू शाखा"), String(active.length), "text-[#0EA5A0]")}
          {stat(tr("या महिन्याची अपेक्षित फी"), inr(expected))}
          {stat(tr("या महिन्यात मिळाले"), inr(received), "text-emerald-600")}
          {stat(tr("एकूण बाकी (सर्व महिने)"), inr(totalDue), totalDue > 0 ? "text-red-600" : "")}
        </div>
        <OrdersSwitch initial={await showFishOrders()} ordersHref={await adminHref("/orders")} />
        {rows.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-[#071C2C]/60">{tr("अजून शाखा नाही. «नवीन शाखा» दाबा.")}</p>}
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-[#071C2C]/10">
          <table className="w-full text-left text-sm">
            <thead><tr className="bg-[#F4F7F5] text-xs font-bold text-[#071C2C]/60">
              <th className="px-4 py-3">{tr("शाखा")}</th><th>{tr("स्थिती")}</th><th>{tr("मासिक फी")}</th><th>{tr("या महिन्याचे")}</th><th>{tr("बाकी महिने")}</th><th />
            </tr></thead>
            <tbody>
              {await Promise.all(rows.map(async (r) => (
                <tr key={r.id} className="border-t border-[#071C2C]/8">
                  <td className="px-4 py-3 font-bold">{tr(r.name)}</td>
                  <td><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${r.is_active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{r.is_active ? tr("सुरू") : tr("बंद")}</span></td>
                  <td className="tabular-nums">{r.fee > 0 ? inr(r.fee) : "—"}</td>
                  <td>{r.fee === 0 ? "—" : r.dueNow === 0 ? <span className="font-bold text-emerald-600">{tr("भरले")}</span> : <span className="font-bold text-red-600">{tr("बाकी")}{r.dueNow < r.fee ? ` ${inr(r.dueNow)}` : ""}</span>}</td>
                  <td className="tabular-nums">{r.dues.length || "—"}</td>
                  <td className="px-4 text-right"><Link href={await adminHref(`/branches/${r.id}`)} className="font-bold text-[#0EA5A0] hover:underline">{tr("उघडा →")}</Link></td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Head office: executive dashboard.
  return <HeadDashboard sp={await searchParams} />;
}
