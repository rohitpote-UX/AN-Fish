import { getAdminLang, getTr } from "@/lib/adminLang";
import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, HandCoins, IndianRupee, Phone, Users, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { adminHref, requireSession, todayIST } from "@/lib/adminAuth";
import { fmtInr } from "@/lib/dateRange";
import { monthName, slipText } from "@/lib/staffSlip";
import { AttendanceGrid } from "./AttendanceGrid";
import { AddStaffButton, AttendanceButtons, Avatar, DeletePayment, EditStaff, MarkAllPresent, PayStaff, SlipButton } from "./StaffClient";

const ST: Record<string, { t: string; cls: string; bar: string }> = {
  present: { t: "हजर", cls: "bg-emerald-100 text-emerald-700", bar: "#16A36A" },
  half: { t: "अर्धा", cls: "bg-amber-100 text-amber-800", bar: "#F5B83D" },
  absent: { t: "गैरहजर", cls: "bg-red-100 text-red-700", bar: "#DC5252" },
  leave: { t: "रजा", cls: "bg-sky-100 text-sky-800", bar: "#3BA4DB" },
};
const KIND: Record<string, { t: string; cls: string }> = { salary: { t: "पगार", cls: "bg-emerald-100 text-emerald-700" }, advance: { t: "उचल", cls: "bg-amber-100 text-amber-800" }, bonus: { t: "बोनस", cls: "bg-violet-100 text-violet-800" } };
const MODE: Record<string, string> = { cash: "रोख", upi: "UPI", bank: "बँक" };

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ branch?: string; day?: string; month?: string }> }) {
  const tr = await getTr();
  const lang = await getAdminLang();
  const s = await requireSession();
  const sp = await searchParams;
  const isHead = s.role === "abnexa" || s.role === "super_admin";
  const today = todayIST();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.day ?? "") && sp.day! <= today ? sp.day! : today;
  const [branches] = await db().query<RowDataPacket[]>(isHead ? "SELECT id, name FROM branches WHERE is_active=1 ORDER BY id" : "SELECT id, name FROM branches WHERE id=?", isHead ? [] : [s.branchId ?? 0]);
  const chosen = isHead && /^\d+$/.test(sp.branch ?? "") ? Number(sp.branch) : null;
  const b = branches.find((x) => x.id === chosen) ?? branches[0];
  if (!b) return <p className="p-10 text-center text-[#7A8794]">{tr("शाखा सापडली नाही.")}</p>;
  const short = (n: string) => String(n).replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "");
  const branchName = short(String(b.name));

  const [staff] = await db().query<RowDataPacket[]>("SELECT id, name, phone, job_title, monthly_salary, DATE_FORMAT(joined_on,'%Y-%m-%d') AS joined, is_active FROM staff WHERE branch_id=? ORDER BY is_active DESC, name", [b.id]);
  const [att] = await db().query<RowDataPacket[]>("SELECT staff_id, status FROM staff_attendance WHERE day=? AND staff_id IN (SELECT id FROM staff WHERE branch_id=?)", [day, b.id]);
  const dayMap = new Map(att.map((a) => [a.staff_id as number, a.status as string]));
  const month = day.slice(0, 7);
  const [mon] = await db().query<RowDataPacket[]>(
    "SELECT staff_id, status, COUNT(*) AS n FROM staff_attendance WHERE day BETWEEN ? AND LAST_DAY(?) AND staff_id IN (SELECT id FROM staff WHERE branch_id=?) GROUP BY staff_id, status", [`${month}-01`, `${month}-01`, b.id]);
  const cnt = (id: number, st: string) => Number(mon.find((m) => m.staff_id === id && m.status === st)?.n ?? 0);
  const daysInMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const [adv] = await db().query<RowDataPacket[]>(
    `SELECT staff_id, COALESCE(SUM(CASE WHEN kind='advance' THEN amount END),0) AS adv, COALESCE(SUM(advance_recovered),0) AS rec
     FROM staff_payments WHERE is_deleted=0 AND staff_id IN (SELECT id FROM staff WHERE branch_id=?) GROUP BY staff_id`, [b.id]);
  const [monPay] = await db().query<RowDataPacket[]>(
    `SELECT staff_id, COALESCE(SUM(CASE WHEN kind='salary' AND for_month=? THEN amount + advance_recovered END),0) AS settled,
            COALESCE(SUM(CASE WHEN day BETWEEN ? AND LAST_DAY(?) THEN amount END),0) AS given_month
     FROM staff_payments WHERE is_deleted=0 AND staff_id IN (SELECT id FROM staff WHERE branch_id=?) GROUP BY staff_id`, [month, `${month}-01`, `${month}-01`, b.id]);
  const advOut = (id: number) => { const a = adv.find((x) => x.staff_id === id); return a ? Number(a.adv) - Number(a.rec) : 0; };
  const settled = (id: number) => Number(monPay.find((x) => x.staff_id === id)?.settled ?? 0);
  const [history] = await db().query<RowDataPacket[]>(
    `SELECT p.id, DATE_FORMAT(p.day,'%Y-%m-%d') AS day, p.kind, p.amount, p.for_month, p.advance_recovered, p.payment_mode, p.note, s.id AS staff_id, s.name, s.phone
     FROM staff_payments p JOIN staff s ON s.id=p.staff_id WHERE p.is_deleted=0 AND p.branch_id=? ORDER BY p.day DESC, p.id DESC LIMIT 60`, [b.id]);
  const base = await adminHref("/staff");

  // Month register (हजेरी पत्रक): any month up to the current one
  const regMonth = /^\d{4}-\d{2}$/.test(sp.month ?? "") && sp.month! <= today.slice(0, 7) ? sp.month! : month;
  const [regRows] = await db().query<RowDataPacket[]>(
    "SELECT staff_id, DATE_FORMAT(day,'%Y-%m-%d') AS d, status FROM staff_attendance WHERE day BETWEEN ? AND LAST_DAY(?) AND staff_id IN (SELECT id FROM staff WHERE branch_id=?)",
    [`${regMonth}-01`, `${regMonth}-01`, b.id]);
  const regMarks: Record<number, Record<string, "present" | "half" | "absent" | "leave">> = {};
  for (const r of regRows) (regMarks[r.staff_id] ??= {})[r.d] = r.status;
  const shiftMonth = (ym: string, n: number) => { const d = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
  const regHref = (ym: string) => `${base}?${new URLSearchParams({ ...(isHead ? { branch: String(b.id) } : {}), ...(sp.day ? { day } : {}), month: ym })}#register`;
  const regStaff = staff.filter((x) => x.is_active || regMarks[x.id]);

  const active = staff.filter((x) => x.is_active);
  const gone = staff.filter((x) => !x.is_active);
  const earnedOf = (x: RowDataPacket) => (Number(x.monthly_salary) / daysInMonth) * (cnt(x.id, "present") + cnt(x.id, "half") * 0.5);
  const presentToday = active.filter((x) => dayMap.get(x.id) === "present" || dayMap.get(x.id) === "half").length;
  const unmarked = active.filter((x) => !dayMap.has(x.id)).length;
  const totalEarned = active.reduce((a, x) => a + earnedOf(x), 0);
  const givenMonth = monPay.reduce((a, x) => a + Number(x.given_month), 0);
  const totalAdv = staff.reduce((a, x) => a + Math.max(0, advOut(x.id)), 0);

  const kpi = (Icon: typeof Users, label: string, value: string, sub: string, tone: string) => (
    <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#172B3A]/8">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl" style={{ background: `${tone}18`, color: tone }}><Icon className="size-6" /></span>
      <div className="min-w-0"><p className="text-xs font-semibold text-[#7A8794]">{label}</p><p className="text-2xl font-extrabold tabular-nums">{value}</p><p className="truncate text-xs text-[#7A8794]">{sub}</p></div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold">{tr("कर्मचारी आणि पगार")}</h1>
          <p className="text-sm text-[#7A8794]">{tr(branchName)}{" "}{tr("· हजेरी, पगार, उचल — सगळे एकाच ठिकाणी")}</p>
        </div>
        <AddStaffButton branchId={b.id} branches={isHead ? branches.map((x) => ({ id: x.id, name: short(String(x.name)) })) : undefined} />
      </div>
      {isHead && branches.length > 1 && <div className="flex flex-wrap gap-2">{branches.map((x) => <Link key={x.id} href={`${base}?branch=${x.id}`} className={`rounded-full px-3.5 py-2 text-sm font-bold ${x.id === b.id ? "bg-[#071D2B] text-white" : "bg-white ring-1 ring-[#172B3A]/12"}`}>{tr(short(String(x.name)))}</Link>)}</div>}

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpi(Users, day === today ? tr("आज हजर") : tr("{0} ला हजर", day), `${presentToday} / ${active.length}`, unmarked ? tr("{0} जणांची हजेरी बाकी", unmarked) : tr("सर्वांची हजेरी झाली"), "#0EA5A0")}
        {kpi(IndianRupee, tr("या महिन्यात कमावलेला पगार"), fmtInr(totalEarned), tr("{0} · हजेरीनुसार अंदाजे", monthName(month, lang)), "#3B82C4")}
        {kpi(Wallet, tr("या महिन्यात दिलेले"), fmtInr(givenMonth), tr("पगार + उचल + बोनस"), "#16A36A")}
        {kpi(HandCoins, tr("एकूण उचल बाकी"), fmtInr(totalAdv), tr("परत यायची रक्कम"), totalAdv > 0 ? "#DC5252" : "#7A8794")}
      </div>

      {/* attendance */}
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarCheck className="size-5 text-[#0EA5A0]" />{" "}{tr("हजेरी")}{" "}<span className="text-sm font-semibold text-[#7A8794]">· {day.split("-").reverse().join("/")}</span></h2>
          <div className="flex flex-wrap items-center gap-2">
            {active.length > 0 && <MarkAllPresent branchId={b.id} day={day} pending={unmarked} />}
            <form action={base} className="flex items-center gap-2">
              {isHead && <input type="hidden" name="branch" value={b.id} />}
              <input type="date" name="day" defaultValue={day} max={today} className="h-10 rounded-xl border border-[#172B3A]/15 px-3 text-sm font-semibold" />
              <button className="h-10 rounded-xl bg-[#071D2B] px-4 text-sm font-bold text-white">{tr("पहा")}</button>
            </form>
          </div>
        </div>
        {active.length === 0 ? <p className="py-10 text-center text-[#7A8794]">{tr("अजून कर्मचारी नाहीत. वर «नवीन कर्मचारी» दाबा.")}</p> : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0">
            {active.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#F7F9FA] p-3 ring-1 ring-[#172B3A]/6">
                <Avatar id={x.id} name={x.name} size={40} />
                <div className="min-w-[110px] flex-1"><p className="font-extrabold leading-tight">{tr(x.name)}</p><p className="text-xs text-[#7A8794]">{tr(x.job_title ?? "—")}</p></div>
                <div className="w-full sm:w-[300px]"><AttendanceButtons key={`${x.id}-${day}-${dayMap.get(x.id) ?? ""}`} staffId={x.id} day={day} current={dayMap.get(x.id) ?? null} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* month register */}
      <section id="register" className="scroll-mt-20 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarDays className="size-5 text-[#0EA5A0]" />{" "}{tr("महिन्याचे हजेरी पत्रक")}</h2>
          <div className="flex items-center gap-1 rounded-2xl bg-[#F5F7FA] p-1">
            <Link href={regHref(shiftMonth(regMonth, -1))} aria-label={tr("मागील महिना")} className="grid size-10 place-items-center rounded-xl hover:bg-white"><ChevronLeft className="size-5" /></Link>
            <span className="min-w-[150px] text-center font-extrabold">{monthName(regMonth, lang)}</span>
            {regMonth < today.slice(0, 7)
              ? <Link href={regHref(shiftMonth(regMonth, 1))} aria-label={tr("पुढील महिना")} className="grid size-10 place-items-center rounded-xl hover:bg-white"><ChevronRight className="size-5" /></Link>
              : <span className="grid size-10 place-items-center text-[#172B3A]/20"><ChevronRight className="size-5" /></span>}
          </div>
        </div>
        <AttendanceGrid key={`${b.id}-${regMonth}-${JSON.stringify(regMarks)}`} month={regMonth} today={today} marks={regMarks} staff={regStaff.map((x) => ({ id: x.id, name: x.name, job: x.job_title ?? null, salary: Number(x.monthly_salary) }))} />
      </section>

      {/* salary cards */}
      <section>
        <h2 className="mb-3 text-lg font-bold">{tr("पगार खाते —")}{" "}{monthName(month, lang)}</h2>
        {active.length === 0 ? null : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">
            {active.map((x) => {
              const salary = Number(x.monthly_salary);
              const earned = earnedOf(x);
              const paid = settled(x.id);
              const out = advOut(x.id);
              const due = Math.max(0, earned - paid);
              const counts = (["present", "half", "absent", "leave"] as const).map((k) => [k, cnt(x.id, k)] as const);
              const marked = counts.reduce((a, [, n]) => a + n, 0);
              return (
                <article key={x.id} className="flex min-w-0 flex-col rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
                  <div className="flex items-start gap-3">
                    <Avatar id={x.id} name={x.name} size={52} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-extrabold">{tr(x.name)}</p>
                      <p className="flex flex-wrap items-center gap-x-2 text-sm text-[#7A8794]">
                        <span>{tr(x.job_title ?? "—")}</span>
                        {x.phone && <a href={`tel:${x.phone}`} className="!min-h-0 flex items-center gap-1 hover:text-[#0EA5A0]"><Phone className="size-3.5" />{x.phone}</a>}
                      </p>
                      <p className="mt-1 text-xs font-bold text-[#172B3A]/70">{tr("मासिक पगार")}{" "}{salary > 0 ? fmtInr(salary) : "—"}</p>
                    </div>
                    <EditStaff id={x.id} name={x.name} phone={x.phone ?? ""} title={tr(x.job_title ?? "")} salary={salary} joined={x.joined ?? ""} active />
                  </div>

                  {/* attendance strip */}
                  <div className="mt-4">
                    <div className="flex h-2.5 overflow-hidden rounded-full bg-[#172B3A]/6" title={tr("{0} / {1} दिवस", marked, daysInMonth)}>
                      {counts.map(([k, n]) => n > 0 && <div key={k} style={{ width: `${(n / daysInMonth) * 100}%`, background: ST[k].bar }} />)}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {counts.map(([k, n]) => <span key={k} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${n ? ST[k].cls : "bg-[#172B3A]/5 text-[#172B3A]/40"}`}>{tr(ST[k].t)} {n}</span>)}
                    </div>
                  </div>

                  {/* money */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-[#F3F6F8] px-2 py-2.5"><p className="text-[11px] font-bold text-[#7A8794]">{tr("कमावलेला")}</p><p className="font-extrabold tabular-nums">{salary > 0 ? fmtInr(earned) : "—"}</p></div>
                    <div className="rounded-2xl bg-[#16A36A]/8 px-2 py-2.5"><p className="text-[11px] font-bold text-[#16A36A]">{tr("दिलेला पगार")}</p><p className="font-extrabold tabular-nums text-[#16A36A]">{fmtInr(paid)}</p></div>
                    <div className={`rounded-2xl px-2 py-2.5 ${out > 0 ? "bg-[#DC5252]/8" : "bg-[#F3F6F8]"}`}><p className={`text-[11px] font-bold ${out > 0 ? "text-[#DC5252]" : "text-[#7A8794]"}`}>{tr("उचल बाकी")}</p><p className={`font-extrabold tabular-nums ${out > 0 ? "text-[#DC5252]" : ""}`}>{fmtInr(out)}</p></div>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#071D2B] px-4 py-3 text-white">
                    <span className="text-sm font-bold text-white/70">{tr("देणे बाकी")}{out > 0 && due > 0 ? tr(" (उचल कपातीआधी)") : ""}</span>
                    <span className="text-2xl font-extrabold tabular-nums">{fmtInr(due)}</span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <PayStaff staffId={x.id} name={x.name} phone={x.phone} branch={branchName} month={month} today={today} earned={earned} settled={paid} advanceOut={out} initialKind="salary" />
                    <PayStaff staffId={x.id} name={x.name} phone={x.phone} branch={branchName} month={month} today={today} earned={earned} settled={paid} advanceOut={out} initialKind="advance" variant="soft" />
                    <Link href={`${base}/${x.id}`} className="flex !min-h-0 h-11 items-center gap-1 rounded-xl px-3 text-sm font-bold text-[#0B7F7B] hover:bg-[#0EA5A0]/8">{tr("खाते")}{" "}<ChevronRight className="size-4" /></Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-xs text-[#7A8794]">{tr("«कमावलेला» = मासिक पगार ÷")}{" "}{daysInMonth}{" "}{tr("दिवस × (हजर + अर्धा दिवस × ०.५). पगार / उचल दिल्यावर ती रक्कम आपोआप «खर्च» आणि «रोख बंद करणे» मध्ये जाते.")}</p>
      </section>

      {/* history */}
      <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-[#172B3A]/8">
        <div className="flex items-center justify-between px-5 pt-5"><h2 className="text-lg font-bold">{tr("पगार / उचल — कधी किती दिले")}</h2><span className="text-xs font-semibold text-[#7A8794]">{tr("शेवटच्या 60 नोंदी")}</span></div>
        {history.length === 0 ? <p className="p-10 text-center text-[#7A8794]">{tr("अजून पगार किंवा उचल दिलेली नाही.")}</p> : (
          <ul className="mt-3 divide-y divide-[#172B3A]/6">
            {history.map((h) => {
              const text = slipText({ name: h.name, kind: h.kind, amount: Number(h.amount), recovered: Number(h.advance_recovered), forMonth: h.for_month, day: h.day, mode: h.payment_mode, branch: branchName });
              return (
                <li key={h.id} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-[#F7F9FA]">
                  <Avatar id={h.staff_id} name={h.name} size={38} />
                  <div className="min-w-[140px] flex-1">
                    <Link href={`${base}/${h.staff_id}`} className="!min-h-0 font-extrabold hover:text-[#0EA5A0]">{tr(h.name)}</Link>
                    <p className="text-xs text-[#7A8794]">{h.day.split("-").reverse().join("/")} · {tr(MODE[h.payment_mode])}{h.for_month ? ` · ${monthName(h.for_month, lang)}` : ""}{h.note ? ` · ${h.note}` : ""}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${KIND[h.kind].cls}`}>{tr(KIND[h.kind].t)}</span>
                  <div className="w-28 text-right">
                    <p className="text-lg font-extrabold tabular-nums">{fmtInr(Number(h.amount))}</p>
                    {Number(h.advance_recovered) > 0 && <p className="text-[11px] font-semibold text-[#7A8794]">{tr("+ उचल कपात")}{" "}{fmtInr(Number(h.advance_recovered))}</p>}
                  </div>
                  <div className="flex"><SlipButton phone={h.phone} text={text} /><DeletePayment id={h.id} /></div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {gone.length > 0 && (
        <details className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
          <summary className="cursor-pointer font-extrabold text-[#7A8794]">{tr("कामावरून काढलेले (")}{gone.length})</summary>
          <ul className="mt-3 divide-y divide-[#172B3A]/6">
            {gone.map((x) => (
              <li key={x.id} className="flex items-center gap-3 py-3">
                <Avatar id={x.id} name={x.name} size={36} />
                <div className="flex-1"><p className="font-bold">{tr(x.name)}</p><p className="text-xs text-[#7A8794]">{tr(x.job_title ?? "—")}{advOut(x.id) > 0 ? tr(" · उचल बाकी {0}", fmtInr(advOut(x.id))) : ""}</p></div>
                <Link href={`${base}/${x.id}`} className="!min-h-0 text-sm font-bold text-[#0B7F7B]">{tr("खाते")}</Link>
                <EditStaff id={x.id} name={x.name} phone={x.phone ?? ""} title={tr(x.job_title ?? "")} salary={Number(x.monthly_salary)} joined={x.joined ?? ""} active={false} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
