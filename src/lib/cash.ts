import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { SALES, SALES_JOINS } from "@/lib/salesSql";

/** SQL: the calendar day in India of a TIMESTAMP column. */
export const IST = (col: string) => `DATE(CONVERT_TZ(${col}, @@session.time_zone, '+05:30'))`;
/** SQL: the day a bill's money was received (NULL while unpaid). A bill can be paid on a later day than it was made. */
export const PAID_DAY = `GREATEST(bill_day, ${IST("paid_at")})`;

/**
 * Sales of the days a branch made no bills, worked out from the closing stock (same rule as every sales report).
 * How the customers paid is not known, so the books and the cash closing both take it as cash.
 */
export async function noBillSales(from: string, to: string, branchId: number | null): Promise<{ branchId: number; day: string; amount: number }[]> {
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT sd.branch_id, DATE_FORMAT(sd.day,'%Y-%m-%d') AS d, SUM(${SALES}) amt FROM stock_days sd
       LEFT JOIN (SELECT branch_id, fish_id, day, SUM(qty_kg) AS q FROM wastage WHERE is_deleted=0 GROUP BY branch_id, fish_id, day) w
         ON w.branch_id=sd.branch_id AND w.fish_id=sd.fish_id AND w.day=sd.day${SALES_JOINS}
     WHERE sd.day BETWEEN ? AND ?${branchId ? " AND sd.branch_id=?" : ""} AND bd.day IS NULL AND sd.closing_kg IS NOT NULL GROUP BY sd.branch_id, sd.day HAVING amt > 0`,
    branchId ? [from, to, branchId] : [from, to]);
  return rows.map((x) => ({ branchId: Number(x.branch_id), day: String(x.d), amount: r2(n(x.amt)) }));
}

/** Everything that moved a branch's cash on one day. */
type Flow = {
  cash: number; lateCash: number; // cash from bills; lateCash = the part that was for earlier days' bills
  noBill: number; // sales of a day without bills (from the closing stock)
  upi: number; other: number;
  expenses: number; purchases: number; // purchases = paid at purchase + paid to suppliers later
  vouchers: number; // cash entries made in the books: bank deposit (−), cash withdrawn from the bank (+), owner's drawings (−)…
};
const n = (v: unknown) => Number(v ?? 0);
const r2 = (v: number) => Math.round(v * 100) / 100;
const net = (f: Flow) => f.cash + f.noBill - f.expenses - f.purchases + f.vouchers;
const nextDay = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
/** Cash that should be in the drawer on the morning of `day`: the last count, plus whatever moved on days nobody closed since. */
const carried = (flow: (b: number, d: string) => Flow, branchId: number, lastDay: string, lastCount: number, day: string) => {
  let v = lastCount;
  for (let d = nextDay(lastDay); d < day; d = nextDay(d)) v += net(flow(branchId, d));
  return r2(v);
};

/** Cash movements per branch and day, keyed "branchId|YYYY-MM-DD". */
async function cashFlows(from: string, to: string, branchId: number | null): Promise<(branch: number, day: string) => Flow> {
  const m = new Map<string, Flow>();
  const get = (b: unknown, d: unknown) => {
    const k = `${b}|${d}`;
    let f = m.get(k);
    if (!f) m.set(k, (f = { cash: 0, lateCash: 0, noBill: 0, upi: 0, other: 0, expenses: 0, purchases: 0, vouchers: 0 }));
    return f;
  };
  const q = async (sql: string, args: unknown[]) => (await db().query<RowDataPacket[]>(sql, args))[0];
  const bw = branchId ? " AND branch_id=?" : "";
  const args = branchId ? [from, to, branchId] : [from, to];
  const D = (col: string) => `DATE_FORMAT(${col},'%Y-%m-%d')`;

  for (const x of await q(
    `SELECT branch_id, ${D(PAID_DAY)} AS d, SUM(cash_amount) AS cash, SUM(upi_amount) AS upi, SUM(other_amount) AS other,
            SUM(CASE WHEN bill_day < ${PAID_DAY} THEN cash_amount ELSE 0 END) AS late
     FROM bills WHERE is_void=0 AND paid_at IS NOT NULL AND ${PAID_DAY} BETWEEN ? AND ?${bw} GROUP BY branch_id, d`, args)) {
    const f = get(x.branch_id, x.d);
    f.cash = n(x.cash); f.lateCash = n(x.late); f.upi = n(x.upi); f.other = n(x.other);
  }
  for (const x of await noBillSales(from, to, branchId)) get(x.branchId, x.day).noBill = x.amount;
  for (const x of await q(`SELECT branch_id, ${D("day")} AS d, SUM(amount) AS a FROM expenses WHERE payment_mode='cash' AND is_deleted=0 AND branch_id IS NOT NULL AND day BETWEEN ? AND ?${bw} GROUP BY branch_id, d`, args)) get(x.branch_id, x.d).expenses += n(x.a);
  for (const x of await q(`SELECT branch_id, ${D("day")} AS d, SUM(paid) AS a FROM purchases WHERE payment_mode='cash' AND status='received' AND day BETWEEN ? AND ?${bw} GROUP BY branch_id, d`, args)) get(x.branch_id, x.d).purchases += n(x.a);
  for (const x of await q(`SELECT branch_id, ${D("day")} AS d, SUM(amount) AS a FROM supplier_payments WHERE payment_mode='cash' AND branch_id IS NOT NULL AND day BETWEEN ? AND ?${bw} GROUP BY branch_id, d`, args)) get(x.branch_id, x.d).purchases += n(x.a);
  // An «opening balance» voucher is not money moving: the drawer's opening is typed in the closing form.
  for (const x of await q(
    `SELECT l.account, ${D("v.day")} AS d, SUM(l.debit - l.credit) AS a FROM acc_voucher_lines l JOIN acc_vouchers v ON v.id=l.voucher_id
     WHERE v.is_deleted=0 AND v.kind<>'opening' AND v.day BETWEEN ? AND ? AND ${branchId ? "l.account=?" : "l.account LIKE 'cash:%'"} GROUP BY l.account, d`,
    branchId ? [from, to, `cash:${branchId}`] : [from, to])) get(String(x.account).slice(5), x.d).vouchers += n(x.a);

  return (b, d) => get(b, d);
}

export type CashPosition = {
  cashSales: number; lateCash: number; noBillSales: number; upiSales: number; otherSales: number;
  cashExpenses: number; cashPaid: number;   // cash paid out: expenses + purchases + supplier payments
  cashVouchers: number;                      // bank deposits / withdrawals and other cash entries from the books (+ in, − out)
  carried: number | null;                    // what the drawer should hold this morning (last count + days not closed since); null = never closed before
};

/** All the numbers behind a day's cash: what came in by cash, what went out, and where the drawer started. */
export async function getCashPosition(branchId: number, day: string): Promise<CashPosition> {
  const [prev] = await db().query<RowDataPacket[]>("SELECT DATE_FORMAT(day,'%Y-%m-%d') AS d, counted_cash FROM cash_closings WHERE branch_id=? AND day<? ORDER BY day DESC LIMIT 1", [branchId, day]);
  const flow = await cashFlows(prev[0] ? String(prev[0].d) : day, day, branchId);
  const f = flow(branchId, day);
  return {
    cashSales: f.cash, lateCash: f.lateCash, noBillSales: f.noBill, upiSales: f.upi, otherSales: f.other,
    cashExpenses: f.expenses, cashPaid: f.expenses + f.purchases, cashVouchers: f.vouchers,
    carried: prev[0] ? carried(flow, branchId, String(prev[0].d), n(prev[0].counted_cash), day) : null,
  };
}

/** `gap` = opening typed that morning − what the last count says should have been there (negative = cash missing overnight). */
export type Closing = Flow & { branchId: number; branch: string; day: string; opening: number; gap: number; expected: number; counted: number; diff: number; by: string | null };

/**
 * Closed days, newest first. Opening and counted cash are what the staff entered; everything else is worked out from
 * the entries as they are NOW. So when an old bill is cancelled, or an expense is added to / removed from a closed day,
 * that day's expected cash and difference follow by themselves (the figures saved at closing time are only a record).
 */
export async function loadClosings(from: string, to: string, branchId: number | null, limit = 100_000): Promise<Closing[]> {
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT c.branch_id, b.name AS branch, DATE_FORMAT(c.day,'%Y-%m-%d') AS d, c.opening_cash, c.counted_cash, u.name AS by_name,
            DATE_FORMAT(p.day,'%Y-%m-%d') AS prev_d, p.counted_cash AS prev_counted
     FROM cash_closings c JOIN branches b ON b.id=c.branch_id LEFT JOIN users u ON u.id=c.closed_by
       LEFT JOIN cash_closings p ON p.branch_id=c.branch_id AND p.day=(SELECT MAX(x.day) FROM cash_closings x WHERE x.branch_id=c.branch_id AND x.day<c.day)
     WHERE c.day BETWEEN ? AND ?${branchId ? " AND c.branch_id=?" : ""} ORDER BY c.day DESC, c.branch_id LIMIT ?`,
    branchId ? [from, to, branchId, limit] : [from, to, limit]);
  if (!rows.length) return [];
  const first = rows.map((x) => String(x.prev_d ?? x.d)).sort()[0];
  const flow = await cashFlows(first, String(rows[0].d), branchId);
  return rows.map((x) => {
    const b = Number(x.branch_id), day = String(x.d), f = flow(b, day);
    const expected = r2(n(x.opening_cash) + net(f)), counted = n(x.counted_cash);
    const gap = x.prev_d ? r2(n(x.opening_cash) - carried(flow, b, String(x.prev_d), n(x.prev_counted), day)) : 0;
    return { ...f, branchId: b, branch: String(x.branch), day, opening: n(x.opening_cash), gap, expected, counted, diff: r2(counted - expected), by: x.by_name ?? null };
  });
}
