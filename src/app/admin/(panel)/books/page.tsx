import { getAdminLang, getTr } from "@/lib/adminLang";
import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { AlertTriangle, Download, NotebookPen } from "lucide-react";
import { db } from "@/lib/db";
import { adminHref, requireSuper, todayIST } from "@/lib/adminAuth";
import { BOOKS, accMeta, loadCtx, runBook, voucherAccounts, type BookId, type BookReport } from "@/lib/books";
import type { Cell } from "@/lib/reports";
import { PrintButton } from "../reports/PrintButton";
import { DeleteVoucher, VoucherForm } from "./VoucherForm";

const isDate = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
/** Period presets, incl. Indian financial years (April–March). */
function periods(today: string) {
  const [y, m] = today.split("-").map(Number);
  const fy = m >= 4 ? y : y - 1;
  const lm = new Date(Date.UTC(y, m - 2, 1)), lmEnd = new Date(Date.UTC(y, m - 1, 0));
  return [
    { id: "today", label: "आज", from: today, to: today },
    { id: "month", label: "हा महिना", from: `${today.slice(0, 7)}-01`, to: today },
    { id: "lastmonth", label: "मागचा महिना", from: lm.toISOString().slice(0, 10), to: lmEnd.toISOString().slice(0, 10) },
    { id: "fy", label: `आर्थिक वर्ष ${fy}-${String(fy + 1).slice(2)}`, from: `${fy}-04-01`, to: today },
    { id: "lastfy", label: `मागील वर्ष ${fy - 1}-${String(fy).slice(2)}`, from: `${fy - 1}-04-01`, to: `${fy}-03-31` },
  ];
}

export default async function BooksPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const tr = await getTr();
  await requireSuper();
  const sp = await searchParams;
  const today = todayIST();
  const tab = (BOOKS.some((b) => b.id === sp.b) ? sp.b : sp.b === "vouchers" ? "vouchers" : "daybook") as BookId | "vouchers";
  const P = periods(today);
  const preset = P.find((p) => p.id === sp.range) ?? (isDate(sp.from) && isDate(sp.to) ? null : P[1]);
  const from = preset ? preset.from : sp.from!, to = preset ? preset.to : (sp.to! > today ? today : sp.to!);
  const branchId = /^\d+$/.test(sp.branch ?? "") ? Number(sp.branch) : null;
  const [branches] = await db().query<RowDataPacket[]>("SELECT id, name FROM branches ORDER BY id");
  const short = (n: string) => String(n).replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "");
  const base = await adminHref("/books");
  const qs = (o: Record<string, string | null>) => {
    const p = new URLSearchParams({ b: tab });
    if (preset) p.set("range", preset.id); else { p.set("from", from); p.set("to", to); }
    if (branchId) p.set("branch", String(branchId));
    if (sp.acc) p.set("acc", sp.acc);
    for (const [k, v] of Object.entries(o)) { if (v === null) p.delete(k); else p.set(k, v); }
    return p.toString();
  };
  const chip = (on: boolean) => `whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-bold ${on ? "bg-[#071D2B] text-white" : "bg-white ring-1 ring-[#172B3A]/12 hover:ring-[#0EA5A0]"}`;
  const noBranch = tab === "balance" || tab === "vouchers";

  let report: BookReport | null = null;
  if (tab !== "vouchers") report = await runBook(tab, from, to, noBranch ? null : branchId, sp.acc);

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <style>{`@page { size: A4; margin: 10mm; } @media print { body { background: #fff !important; } }`}</style>
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-extrabold">{tr("हिशोब वह्या (CA रिपोर्ट्स)")}</h1>
          <p className="text-sm text-[#7A8794]">{tr("Tally सारखे पूर्ण हिशोब — बिले, खरेदी, खर्च, पगार, पेमेंट यांवरून आपोआप तयार होतात. पुन्हा नोंद करायची गरज नाही.")}</p>
        </div>
      </div>

      {/* books */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {BOOKS.map((b) => <Link key={b.id} href={`${base}?${qs({ b: b.id, acc: null })}`} className={`${chip(tab === b.id)} flex flex-col items-start !py-1.5 leading-tight`}><span>{tr(b.title)}</span><span className={`text-[10px] font-semibold ${tab === b.id ? "text-white/60" : "text-[#7A8794]"}`}>{b.en}</span></Link>)}
        <Link href={`${base}?${qs({ b: "vouchers" })}`} className={`${chip(tab === "vouchers")} flex items-center gap-1.5`}><NotebookPen className="size-4" />{" "}{tr("नोंदी (Vouchers)")}</Link>
      </div>

      {/* period + branch */}
      <section className="space-y-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#172B3A]/8 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          {tab === "balance" ? <span className="mr-1 text-sm font-bold text-[#7A8794]">{tr("या दिवसाचा ताळेबंद:")}</span> : null}
          {P.map((p) => <Link key={p.id} href={`${base}?${qs({ range: p.id, from: null, to: null })}`} className={chip(preset?.id === p.id)}>{tr(p.label)}</Link>)}
          <form action={base} className="ml-auto flex flex-wrap items-center gap-2">
            <input type="hidden" name="b" value={tab} />{branchId && <input type="hidden" name="branch" value={branchId} />}{sp.acc && <input type="hidden" name="acc" value={sp.acc} />}
            <input type="date" name="from" defaultValue={from} max={today} className="h-10 rounded-lg border border-[#172B3A]/15 px-3 text-sm font-semibold" /><span className="text-[#7A8794]">{tr("ते")}</span>
            <input type="date" name="to" defaultValue={to} max={today} className="h-10 rounded-lg border border-[#172B3A]/15 px-3 text-sm font-semibold" />
            <button className="h-10 rounded-lg bg-[#071D2B] px-4 text-sm font-bold text-white">{tr("पहा")}</button>
          </form>
        </div>
        {!noBranch && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#172B3A]/8 pt-3">
            <span className="mr-1 text-xs font-semibold text-[#7A8794]">{tr("शाखा:")}</span>
            <Link href={`${base}?${qs({ branch: null })}`} className={chip(!branchId)}>{tr("संपूर्ण कंपनी")}</Link>
            {branches.map((b) => <Link key={b.id} href={`${base}?${qs({ branch: String(b.id) })}`} className={chip(branchId === b.id)}>{tr(short(b.name))}</Link>)}
          </div>
        )}
        {tab === "ledger" && report?.accounts && (
          <form action={base} className="flex flex-wrap items-center gap-2 border-t border-[#172B3A]/8 pt-3">
            <input type="hidden" name="b" value="ledger" />{preset ? <input type="hidden" name="range" value={preset.id} /> : <><input type="hidden" name="from" value={from} /><input type="hidden" name="to" value={to} /></>}{branchId && <input type="hidden" name="branch" value={branchId} />}
            <span className="text-xs font-semibold text-[#7A8794]">{tr("खाते:")}</span>
            <select name="acc" defaultValue={report.selected} className="h-10 min-w-[260px] rounded-lg border border-[#172B3A]/15 px-3 text-sm font-semibold">
              {report.accounts.map((a) => <option key={a.code} value={a.code}>{tr(a.name)}</option>)}
            </select>
            <button className="h-10 rounded-lg bg-[#071D2B] px-4 text-sm font-bold text-white">{tr("उघडा")}</button>
          </form>
        )}
      </section>

      {tab === "vouchers" ? <Vouchers today={today} /> : report && <BookView report={report} from={from} to={to} branch={branchId ? tr(short(branches.find((b) => b.id === branchId)?.name ?? "")) : tr("संपूर्ण कंपनी")} excel={`/api/reports/export?${qs({ type: `book_${tab}`, b: null })}`} isBalance={tab === "balance"} />}
    </div>
  );
}

/* ------------------------------------------------------------------ report view */
async function BookView({ report, from, to, branch, excel, isBalance }: { report: BookReport; from: string; to: string; branch: string; excel: string; isBalance: boolean }) {
  const tr = await getTr();
  return (
    <>
      <div className="hidden print:block">
        <p className="text-lg font-extrabold">AN FISH WORLD</p>
        <p className="font-bold">{tr(report.title)}</p>
        <p className="text-sm">{isBalance ? "" : tr("कालावधी: {0} ते {1} · ", from.split("-").reverse().join("/"), to.split("-").reverse().join("/"))}{tr("शाखा:")}{" "}{branch}</p>
      </div>
      <div className="flex flex-wrap items-stretch gap-3">
        {report.summary.map((x) => <div key={x.label} className="min-w-[150px] flex-1 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#172B3A]/8"><p className="text-xs font-semibold text-[#7A8794]">{tr(x.label)}</p><p className="mt-1 text-xl font-extrabold tabular-nums">{tr(x.value)}</p></div>)}
        <div className="flex items-center gap-2 print:hidden">
          <a href={excel} className="flex h-11 items-center gap-2 rounded-xl bg-[#16A36A] px-4 text-sm font-bold text-white hover:brightness-110"><Download className="size-4" /> Excel</a>
          <PrintButton />
        </div>
      </div>
      {report.warnings?.map((w) => <p key={w} className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 ring-1 ring-amber-200 print:hidden"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{tr(w)}</p>)}
      <Table r={report} />
      {report.extra?.map((x) => <div key={x.id} className="space-y-2"><h2 className="pt-2 text-lg font-bold">{tr(x.title)}</h2><Table r={x} /></div>)}
    </>
  );
}

async function Table({ r }: { r: BookReport | { columns: BookReport["columns"]; rows: BookReport["rows"]; totals?: BookReport["totals"] } }) {
  const tr = await getTr();
  const f = (v: Cell, kind: string) => {
    if (v === null || v === undefined || v === "") return "";
    if (kind === "inr") { const n = Number(v); return `${n < 0 ? "−" : ""}₹${Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: Math.abs(n) % 1 ? 2 : 0 })}`; }
    if (kind === "kg") return `${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })} kg`;
    if (kind === "date") return String(v).split("-").reverse().join("/");
    return tr(String(v));
  };
  const style = (s: unknown) => s === "head" ? "bg-[#071D2B] text-white font-extrabold" : s === "sub2" ? "bg-[#F5F7FA] font-extrabold" : s === "sub" ? "bg-[#E8F4F3] font-extrabold" : s === "total" ? "bg-[#0EA5A0]/15 font-extrabold" : s === "grand" ? "bg-[#071D2B]/90 text-white text-base font-extrabold" : s === "first" ? "border-t-2 border-[#172B3A]/12" : "";
  if (!r.rows.length) return <p className="rounded-2xl bg-white p-10 text-center text-[#7A8794] shadow-sm ring-1 ring-[#172B3A]/8">{tr("या काळात नोंद नाही.")}</p>;
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8 print:shadow-none print:ring-0">
      <table className="w-full text-left text-sm">
        <thead><tr className="bg-[#F5F7FA] text-xs font-semibold text-[#7A8794]">{r.columns.map((c) => <th key={c.key} className={`px-3 py-2.5 ${c.kind === "inr" || c.kind === "kg" || c.kind === "int" ? "text-right" : ""}`}>{tr(c.label)}</th>)}</tr></thead>
        <tbody>
          {r.rows.map((row, i) => (
            <tr key={i} className={`border-t border-[#172B3A]/6 ${style(row._style)}`}>
              {r.columns.map((c) => <td key={c.key} className={`whitespace-pre-wrap px-3 py-2 ${c.kind === "inr" || c.kind === "kg" || c.kind === "int" ? "text-right tabular-nums" : ""} ${c.key === "label" && String(row.label ?? "").startsWith("  ") ? "pl-8" : ""}`}>{f(row[c.key], c.kind)}</td>)}
            </tr>
          ))}
        </tbody>
        {r.totals && <tfoot><tr className="border-t-2 border-[#071D2B]/20 bg-[#E8F4F3] font-extrabold">{r.columns.map((c) => <td key={c.key} className={`px-3 py-2.5 ${c.kind === "inr" || c.kind === "kg" ? "text-right tabular-nums" : ""}`}>{f(r.totals![c.key] ?? null, c.kind)}</td>)}</tr></tfoot>}
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ manual vouchers */
async function Vouchers({ today }: { today: string }) {
  const tr = await getTr();
  const ctx = await loadCtx();
  const accounts = await voucherAccounts(ctx);
  const [vs] = await db().query<RowDataPacket[]>("SELECT v.*, DATE_FORMAT(v.day,'%Y-%m-%d') d FROM acc_vouchers v WHERE v.is_deleted=0 ORDER BY v.day DESC, v.id DESC LIMIT 100");
  const [ls] = vs.length ? await db().query<RowDataPacket[]>("SELECT * FROM acc_voucher_lines WHERE voucher_id IN (?) ORDER BY id", [vs.map((v) => v.id)]) : [[] as RowDataPacket[]];
  const KIND: Record<string, string> = { opening: tr("सुरुवातीची शिल्लक"), contra: tr("कॉन्ट्रा"), capital: tr("भांडवल"), drawings: tr("मालकाची उचल"), payment: tr("पेमेंट"), receipt: (await getAdminLang()) === "en" ? "Receipt" : "जमा", journal: tr("जर्नल") };
  return (
    <div className="space-y-4">
      <VoucherForm accounts={accounts} branches={[...ctx.branches].map(([id, name]) => ({ id, name }))} today={today} />
      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8">
        <h2 className="px-5 pt-4 text-lg font-bold">{tr("हाताने केलेल्या नोंदी")}</h2>
        <p className="px-5 text-xs text-[#7A8794]">{tr("बिले, खरेदी, खर्च, पगार इ. च्या नोंदी आपोआप होतात — त्या इथे दिसत नाहीत (रोजकीर्द मध्ये दिसतात).")}</p>
        {vs.length === 0 ? <p className="p-8 text-center text-[#7A8794]">{tr("अजून नोंद नाही. सुरुवात «सुरुवातीची शिल्लक (Tally मधून)» ने करा.")}</p> : (
          <table className="mt-3 w-full text-sm">
            <thead><tr className="bg-[#F5F7FA] text-xs font-semibold text-[#7A8794]"><th className="px-5 py-2.5 text-left">#</th><th className="text-left">{tr("तारीख")}</th><th className="text-left">{tr("प्रकार")}</th><th className="text-left">{tr("खाती")}</th><th className="px-3 text-right">{tr("रक्कम")}</th><th /></tr></thead>
            <tbody>{vs.map((v) => {
              const lines = ls.filter((l) => l.voucher_id === v.id);
              return (
                <tr key={v.id} className="border-t border-[#172B3A]/6 align-top">
                  <td className="px-5 py-2.5 font-bold">#{v.id}</td><td className="py-2.5">{String(v.d).split("-").reverse().join("/")}</td>
                  <td className="py-2.5"><span className="rounded-full bg-[#0EA5A0]/10 px-2 py-0.5 text-xs font-bold text-[#0B7F7B]">{KIND[v.kind] ?? v.kind}</span><p className="mt-1 text-xs text-[#7A8794]">{v.narration}</p></td>
                  <td className="py-2.5 text-xs">{lines.map((l) => <p key={l.id}>{Number(l.debit) > 0 ? tr("नावे") : tr("जमा")} · {tr(accMeta(String(l.account), ctx).name)} · ₹{Number(Number(l.debit) || Number(l.credit)).toLocaleString("en-IN")}</p>)}</td>
                  <td className="px-3 py-2.5 text-right font-extrabold tabular-nums">₹{lines.reduce((a, l) => a + Number(l.debit), 0).toLocaleString("en-IN")}</td>
                  <td className="px-3 py-2"><DeleteVoucher id={Number(v.id)} /></td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
