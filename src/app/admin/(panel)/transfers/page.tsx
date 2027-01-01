import { getTr } from "@/lib/adminLang";
import Link from "next/link";
import { shortBranch } from "@/lib/branchName";
import { ArrowLeftRight } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import type { RowDataPacket } from "mysql2";
import { ArrowRight, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { adminHref, canAccessBranch, requireSession, todayIST } from "@/lib/adminAuth";
import { PRESETS, fmtKg, parseRange } from "@/lib/dateRange";
import { TransferButtons, TransferForm } from "./TransferForm";

const short = (n: string) => String(n).replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "");
const STATUS: Record<string, [string, string]> = {
  in_transit: ["वाटेत", "bg-amber-100 text-amber-800"],
  received: ["मिळाला", "bg-emerald-100 text-emerald-800"],
  cancelled: ["रद्द", "bg-red-100 text-red-700"],
};

export default async function TransfersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const tr = await getTr();
  const s = await requireSession();
  const sp = await searchParams;
  const isHead = s.role === "abnexa" || s.role === "super_admin";
  const range = parseRange(sp, "7d");
  const today = todayIST();
  const branchFilter = isHead && /^\d+$/.test(sp.branch ?? "") ? Number(sp.branch) : null;
  const scope = isHead ? branchFilter : s.branchId ?? 0;

  const [branches] = await db().query<RowDataPacket[]>("SELECT id, name FROM branches WHERE is_active=1 ORDER BY id");
  const [fish] = await db().query<RowDataPacket[]>("SELECT id, name_mr FROM fish_items WHERE is_active=1 ORDER BY sort_order, id");
  const [stock] = await db().query<RowDataPacket[]>(
    `SELECT s.branch_id, s.fish_id, s.closing_kg,
        s.opening_kg+s.added_kg+s.transfer_kg
        -(SELECT COALESCE(SUM(w.qty_kg),0) FROM wastage w WHERE w.branch_id=s.branch_id AND w.fish_id=s.fish_id AND w.day=s.day AND w.is_deleted=0)
        -(SELECT COALESCE(SUM(bi.qty_kg),0) FROM bill_items bi JOIN bills bl ON bl.id=bi.bill_id WHERE bl.branch_id=s.branch_id AND bi.fish_id=s.fish_id AND bl.bill_day=s.day AND bl.is_void=0) AS left_kg
     FROM stock_days s WHERE s.day=?${isHead ? "" : " AND s.branch_id=?"}`,
    isHead ? [today] : [today, s.branchId ?? 0],
  );
  const left: Record<number, Record<number, number | null>> = {};
  for (const r of stock) (left[r.branch_id] ??= {})[r.fish_id] = r.closing_kg !== null ? null : Math.max(0, Math.round(Number(r.left_kg) * 100) / 100);

  const where = ["t.sent_day BETWEEN ? AND ?"];
  const args: (string | number)[] = [range.from, range.to];
  if (scope) { where.push("(t.from_branch_id=? OR t.to_branch_id=?)"); args.push(scope, scope); }
  const listSql = (w: string) =>
    `SELECT t.id, t.from_branch_id, t.to_branch_id, t.sent_day, t.received_day, t.status, t.note, t.created_at, fb.name AS from_b, tb.name AS to_b,
       (SELECT GROUP_CONCAT(CONCAT(f.name_mr, ' ', ti.qty_kg, ' kg') ORDER BY f.sort_order SEPARATOR ', ') FROM stock_transfer_items ti JOIN fish_items f ON f.id=ti.fish_id WHERE ti.transfer_id=t.id) AS items,
       (SELECT SUM(ti.qty_kg) FROM stock_transfer_items ti WHERE ti.transfer_id=t.id) AS kg
     FROM stock_transfers t JOIN branches fb ON fb.id=t.from_branch_id JOIN branches tb ON tb.id=t.to_branch_id
     WHERE ${w} ORDER BY t.id DESC LIMIT 300`;
  const [rows] = await db().query<RowDataPacket[]>(listSql(where.join(" AND ")), args);
  // Everything still on the way, whatever day it was sent (so nothing is forgotten).
  const [transit] = await db().query<RowDataPacket[]>(
    listSql(`t.status='in_transit'${scope ? " AND (t.from_branch_id=? OR t.to_branch_id=?)" : ""}`), scope ? [scope, scope] : []);

  const base = await adminHref("/transfers");
  const q = (o: Record<string, string | null>) => {
    const p = new URLSearchParams();
    if (range.preset === "custom") { p.set("from", range.from); p.set("to", range.to); } else p.set("range", range.preset);
    if (branchFilter) p.set("branch", String(branchFilter));
    for (const [k, v] of Object.entries(o)) { if (v === null) p.delete(k); else p.set(k, v); }
    return `${base}?${p}`;
  };
  const chip = (on: boolean) => `whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-bold ${on ? "bg-[#071D2B] text-white" : "bg-white ring-1 ring-[#172B3A]/12 hover:ring-[#0EA5A0]"}`;
  const opts = branches.map((b) => ({ id: b.id as number, name: short(b.name) }));
  const fromOptions = isHead ? opts : opts.filter((b) => b.id === s.branchId);
  const live = rows.filter((r) => r.status !== "cancelled");
  const sentKg = live.filter((r) => !scope || r.from_branch_id === scope).reduce((a, r) => a + Number(r.kg), 0);
  const recvKg = live.filter((r) => r.status === "received" && (!scope || r.to_branch_id === scope)).reduce((a, r) => a + Number(r.kg), 0);
  const route = (r: RowDataPacket) => (
    <span className="flex flex-wrap items-center gap-1.5 font-bold">{tr(short(r.from_b))} <ArrowRight className="size-3.5 text-[#0EA5A0]" /> {tr(short(r.to_b))}</span>
  );
  const actions = (r: RowDataPacket) => r.status === "in_transit" && (
    <TransferButtons id={r.id} canReceive={canAccessBranch(s, r.to_branch_id)} canCancel={canAccessBranch(s, r.from_branch_id)} />
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">{tr("स्टॉक हस्तांतरण (शाखा ते शाखा)")}</h1>
        <p className="text-sm text-[#7A8794]">{tr("एका शाखेतून दुसऱ्या शाखेला माल पाठवा. पाठवताच माल पाठवणाऱ्या शाखेच्या स्टॉकमधून वजा होतो; मिळणाऱ्या शाखेने «माल मिळाला» दाबल्यावर तो त्यांच्या स्टॉकमध्ये जोडला जातो. हा माल विक्री किंवा खरेदी म्हणून मोजला जात नाही.")}</p>
      </div>

      {transit.length > 0 && (
        <section className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-amber-900"><Truck className="size-5" />{" "}{tr("वाटेत असलेला माल (")}{transit.length})</h2>
          <ul className="space-y-2">
            {transit.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-amber-200">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2"><span className="font-extrabold">#{r.id}</span>{route(r)}<span className="text-xs text-[#7A8794]">{String(r.sent_day).slice(0, 10)}</span></p>
                  <p className="text-sm text-[#172B3A]/80">{tr(r.items)} <span className="font-bold">{tr("· एकूण")}{" "}{fmtKg(Number(r.kg))}</span></p>
                  {r.note && <p className="text-xs text-[#7A8794]">{tr(r.note)}</p>}
                </div>
                {actions(r)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
        <h2 className="mb-4 text-lg font-bold">{tr("माल पाठवा")}{" "}<span className="text-sm font-semibold text-[#7A8794]">· {today}</span></h2>
        {opts.length < 2 ? <p className="text-[#7A8794]">{tr("हस्तांतरणासाठी किमान दोन चालू शाखा लागतात.")}</p> : (
          <TransferForm fish={fish.map((f) => ({ id: f.id, name: f.name_mr }))} branches={opts} fromOptions={fromOptions} left={left} isHead={isHead} />
        )}
      </section>

      <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#172B3A]/8">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => <Link key={p.id} href={q({ range: p.id, from: null, to: null })} className={chip(range.preset === p.id)}>{tr(p.label)}</Link>)}
          <form action={base} className="ml-auto flex flex-wrap items-center gap-2">
            {branchFilter && <input type="hidden" name="branch" value={branchFilter} />}
            <input type="date" name="from" defaultValue={range.from} className="h-10 rounded-lg border border-[#172B3A]/15 px-3 text-sm font-semibold" /><span className="text-[#7A8794]">{tr("ते")}</span>
            <input type="date" name="to" defaultValue={range.to} className="h-10 rounded-lg border border-[#172B3A]/15 px-3 text-sm font-semibold" />
            <button className="h-10 rounded-lg bg-[#071D2B] px-4 text-sm font-bold text-white">{tr("पहा")}</button>
          </form>
        </div>
        {isHead && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#172B3A]/8 pt-3">
            <span className="mr-1 text-xs font-semibold text-[#7A8794]">{tr("शाखा:")}</span>
            <Link href={q({ branch: null })} className={chip(!branchFilter)}>{tr("सर्व")}</Link>
            {opts.map((b) => <Link key={b.id} href={q({ branch: String(b.id) })} className={chip(branchFilter === b.id)}>{tr(shortBranch(b.name))}</Link>)}
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[[tr("हस्तांतरणे"), String(live.length)], [scope ? tr("पाठवलेला माल") : tr("एकूण पाठवलेला माल"), fmtKg(sentKg)], [scope ? tr("मिळालेला माल") : tr("एकूण मिळालेला माल"), fmtKg(recvKg)]].map(([a, b]) => (
          <div key={a} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#172B3A]/8"><p className="text-xs font-semibold text-[#7A8794]">{a}</p><p className="mt-1 text-2xl font-extrabold tabular-nums">{b}</p></div>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8">
        {rows.length === 0 ? <EmptyState icon={ArrowLeftRight} title={tr("या कालावधीत हस्तांतरण नाही")} text={tr("शाखांमध्ये माल पाठवल्यावर इथे दिसेल.")} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="bg-[#F5F7FA] text-xs font-semibold text-[#7A8794]"><th className="px-4 py-3">#</th><th>{tr("पाठवले")}</th><th>{tr("कडून → कडे")}</th><th>{tr("माल")}</th><th className="px-3 text-right">{tr("एकूण")}</th><th className="px-3">{tr("स्थिती")}</th><th /></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const [label, cls] = STATUS[r.status] ?? [r.status, ""];
                  return (
                    <tr key={r.id} className={`border-t border-[#172B3A]/8 align-top ${r.status === "cancelled" ? "opacity-50" : ""}`}>
                      <td className="px-4 py-3 font-extrabold">#{r.id}</td>
                      <td className="py-3 whitespace-nowrap">{String(r.sent_day).slice(0, 10)}</td>
                      <td className="py-3">{route(r)}</td>
                      <td className="max-w-[320px] py-3 text-[#172B3A]/80">{tr(r.items)}{r.note && <span className="block text-xs text-[#7A8794]">{tr(r.note)}</span>}</td>
                      <td className="px-3 py-3 text-right font-extrabold tabular-nums">{fmtKg(Number(r.kg))}</td>
                      <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{tr(label)}</span>{r.received_day && <span className="mt-1 block text-[11px] text-[#7A8794]">{String(r.received_day).slice(0, 10)}</span>}</td>
                      <td className="px-3 py-3">{actions(r)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="text-xs text-[#7A8794]">{tr("«रद्द» फक्त माल वाटेत असताना पाठवणारी शाखा करू शकते; माल परत तिच्या आजच्या स्टॉकमध्ये जोडला जातो.")}</p>
    </div>
  );
}
