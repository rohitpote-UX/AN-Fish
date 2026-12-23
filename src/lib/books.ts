import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { SALES, SALES_JOINS, SOLD } from "@/lib/salesSql";
import { IST, PAID_DAY, loadClosings, noBillSales } from "@/lib/cash";
import { EXPENSE_CATEGORIES } from "@/app/admin/(panel)/expenses/categories";
import type { Report } from "@/lib/reports";

/**
 * हिशोब वह्या — double-entry books built automatically from what the shop already records.
 *
 * Nothing is typed twice: every bill, purchase, supplier payment, expense (incl. salary / उचल), cash-closing
 * difference and delivered khajur order is turned into a balanced journal entry on the fly. Only things the
 * software cannot know (opening balances other than suppliers', bank deposits, owner's capital / drawings, bank charges, loans…)
 * are entered by hand as vouchers (acc_vouchers).
 *
 * Account codes:
 *   cash:<branchId>  (0 = head office)   bank   debtor:counter:<branchId>   debtor:khajur
 *   supplier:<id>   creditor:other   sales:fish   sales:khajur   income:delivery   income:cashover   income:other
 *   purchase:fish   purchase:khajur   direct:freight   exp:<category>   exp:cashshort   exp:bank
 *   capital   drawings   opening:diff   c:<id> (accounts created by the user)
 */

export type Section =
  | "cash" | "bank" | "debtors" | "other_asset" | "creditors" | "other_liab" | "capital"
  | "sales" | "other_income" | "purchase" | "direct" | "indirect";
export type Grp = "asset" | "liability" | "equity" | "income" | "expense";
export type Line = { acc: string; dr: number; cr: number };
export type Entry = { day: string; vtype: string; ref: string; branchId: number | null; lines: Line[]; voucherId?: number };
export type Ctx = { branches: Map<number, string>; suppliers: Map<number, string>; custom: Map<number, { name: string; grp: Grp }> };

const GRP_OF: Record<Section, Grp> = {
  cash: "asset", bank: "asset", debtors: "asset", other_asset: "asset",
  creditors: "liability", other_liab: "liability", capital: "equity",
  sales: "income", other_income: "income", purchase: "expense", direct: "expense", indirect: "expense",
};
const DIRECT_EXP = new Set(["transport", "ice_packaging"]);
const short = (n: string) => String(n).replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "");
const r2 = (n: number) => Math.round(n * 100) / 100;
export const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ds = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));

export async function loadCtx(): Promise<Ctx> {
  const [b] = await db().query<RowDataPacket[]>("SELECT id, name FROM branches ORDER BY id");
  const [s] = await db().query<RowDataPacket[]>("SELECT id, name FROM suppliers");
  const [c] = await db().query<RowDataPacket[]>("SELECT id, name, grp FROM acc_accounts");
  return {
    branches: new Map(b.map((x) => [Number(x.id), short(x.name)])),
    suppliers: new Map(s.map((x) => [Number(x.id), String(x.name)])),
    custom: new Map(c.map((x) => [Number(x.id), { name: String(x.name), grp: x.grp as Grp }])),
  };
}

export function accMeta(code: string, ctx: Ctx): { name: string; section: Section; grp: Grp } {
  const [k, a, b] = code.split(":");
  const mk = (name: string, section: Section) => ({ name, section, grp: GRP_OF[section] });
  switch (k) {
    case "cash": return mk(`रोख — ${Number(a) ? ctx.branches.get(Number(a)) ?? `शाखा ${a}` : "मुख्य कार्यालय"}`, "cash");
    case "bank": return mk("बँक / UPI खाते", "bank");
    case "debtor": return a === "khajur" ? mk("खजूर ग्राहक येणे", "debtors") : mk(`काउंटर येणे (पैसे बाकी) — ${ctx.branches.get(Number(b)) ?? b}`, "debtors");
    case "supplier": return mk(`पुरवठादार — ${ctx.suppliers.get(Number(a)) ?? `#${a}`}`, "creditors");
    case "creditor": return mk("इतर देणी (पुरवठादार नमूद नाही)", "creditors");
    case "sales": return a === "khajur" ? mk("खजूर विक्री", "sales") : mk("मासळी विक्री", "sales");
    case "income": return mk(a === "delivery" ? "डिलिव्हरी चार्ज उत्पन्न" : a === "cashover" ? "रोख जास्त (तफावत)" : "इतर उत्पन्न", "other_income");
    case "purchase": return a === "khajur" ? mk("खजूर खरेदी", "purchase") : mk("मासळी खरेदी", "purchase");
    case "direct": return mk("खरेदीवरील वाहतूक / इतर खर्च", "direct");
    case "exp":
      if (a === "cashshort") return mk("रोख कमी (तफावत)", "indirect");
      if (a === "bank") return mk("बँक चार्जेस", "indirect");
      return mk(EXPENSE_CATEGORIES[a as keyof typeof EXPENSE_CATEGORIES] ?? a, DIRECT_EXP.has(a) ? "direct" : "indirect");
    case "capital": return mk("भांडवल (मालक)", "capital");
    case "drawings": return mk("मालकाची उचल (Drawings)", "capital");
    case "opening": return mk("सुरुवातीच्या शिलकीतील फरक", "capital");
    case "c": {
      const c = ctx.custom.get(Number(a));
      const sec: Record<Grp, Section> = { asset: "other_asset", liability: "other_liab", equity: "capital", income: "other_income", expense: "indirect" };
      return c ? mk(c.name, sec[c.grp]) : mk(code, "indirect");
    }
    default: return mk(code, "indirect");
  }
}
/** Balance in the account's natural direction (assets & expenses: debit − credit; others: credit − debit). */
export const natural = (grp: Grp, dr: number, cr: number) => (grp === "asset" || grp === "expense" ? dr - cr : cr - dr);

/** Accounts a voucher may use, for the voucher form. */
export async function voucherAccounts(ctx: Ctx): Promise<{ code: string; name: string; grp: Grp }[]> {
  const codes = [
    ...[0, ...ctx.branches.keys()].map((b) => `cash:${b}`), "bank",
    ...[...ctx.suppliers.keys()].map((s) => `supplier:${s}`), "creditor:other", "debtor:khajur",
    "capital", "drawings", "income:other", "purchase:khajur", "purchase:fish", "exp:bank",
    ...Object.keys(EXPENSE_CATEGORIES).map((c) => `exp:${c}`), ...[...ctx.custom.keys()].map((c) => `c:${c}`),
  ];
  return codes.map((code) => { const m = accMeta(code, ctx); return { code, name: m.name, grp: m.grp }; });
}

/* ------------------------------------------------------------------ the journal */
const OPENING = "सुरुवातीची शिल्लक";
const payAcc = (mode: string, branchId: number | null) => (mode === "cash" ? `cash:${branchId ?? 0}` : "bank");

/** Every balanced entry between two dates (inclusive), oldest first. */
export async function loadEntries(from: string, to: string): Promise<Entry[]> {
  const q = async (sql: string, a: unknown[]) => (await db().query<RowDataPacket[]>(sql, a))[0];
  const out: Entry[] = [];
  const push = (e: Entry) => { e.lines = e.lines.filter((l) => Math.abs(l.dr) > 0.004 || Math.abs(l.cr) > 0.004).map((l) => ({ acc: l.acc, dr: r2(l.dr), cr: r2(l.cr) })); if (e.lines.length) out.push(e); };

  // 1. counter bills: the sale on the bill's day (one entry per branch per day). Money received on a later day is
  //    «येणे» until then, and is entered on the day it came in — so the cash book matches that day's cash closing.
  const sales = new Map<string, { b: number; d: string; n: number; total: number; cash: number; bank: number }>();
  for (const x of await q(
    `SELECT branch_id, DATE_FORMAT(bill_day,'%Y-%m-%d') AS d, DATE_FORMAT(${PAID_DAY},'%Y-%m-%d') AS pd, COUNT(*) n,
            SUM(total) total, SUM(cash_amount) cash, SUM(upi_amount + other_amount) bank
     FROM bills WHERE is_void=0 AND (bill_day BETWEEN ? AND ? OR (paid_at IS NOT NULL AND ${PAID_DAY} BETWEEN ? AND ?)) GROUP BY branch_id, d, pd`, [from, to, from, to])) {
    const b = Number(x.branch_id), d = String(x.d), pd = x.pd === null ? null : String(x.pd), cash = Number(x.cash), bank = Number(x.bank);
    if (d >= from && d <= to) {
      const s = sales.get(`${b}|${d}`) ?? { b, d, n: 0, total: 0, cash: 0, bank: 0 };
      s.n += Number(x.n); s.total += Number(x.total);
      if (pd === d) { s.cash += cash; s.bank += bank; }
      sales.set(`${b}|${d}`, s);
    }
    if (pd !== null && pd !== d && pd >= from && pd <= to) push({ day: pd, vtype: "जमा", ref: `${d.split("-").reverse().join("/")} च्या ${x.n} बिलांचे पैसे मिळाले`, branchId: b, lines: [
      { acc: `cash:${b}`, dr: cash, cr: 0 }, { acc: "bank", dr: bank, cr: 0 }, { acc: `debtor:counter:${b}`, dr: 0, cr: cash + bank },
    ] });
  }
  for (const { b, d, n, total, cash, bank } of sales.values()) push({ day: d, vtype: "विक्री", ref: `काउंटर विक्री — ${n} बिले`, branchId: b, lines: [
    { acc: `cash:${b}`, dr: cash, cr: 0 }, { acc: "bank", dr: bank, cr: 0 },
    { acc: `debtor:counter:${b}`, dr: total - cash - bank, cr: 0 }, { acc: "sales:fish", dr: 0, cr: total },
  ] });
  // 2. days a branch did not bill: sales come from the closing stock count (same rule as every sales report)
  for (const { branchId: b, day, amount } of await noBillSales(from, to, null)) {
    push({ day, vtype: "विक्री", ref: "विक्री (क्लोजिंग स्टॉकवरून, बिल नाही)", branchId: b, lines: [{ acc: `cash:${b}`, dr: amount, cr: 0 }, { acc: "sales:fish", dr: 0, cr: amount }] });
  }
  // 3. purchases
  for (const x of await q(
    `SELECT p.*, s.name AS sup FROM purchases p LEFT JOIN suppliers s ON s.id=p.supplier_id WHERE p.status='received' AND p.day BETWEEN ? AND ?`, [from, to])) {
    const b = Number(x.branch_id), paid = Number(x.paid), total = Number(x.total);
    push({ day: ds(x.day), vtype: "खरेदी", ref: `खरेदी #${x.id}${x.sup ? ` — ${x.sup}` : x.source ? ` — ${x.source}` : ""}`, branchId: b, lines: [
      { acc: "purchase:fish", dr: Number(x.items_total), cr: 0 }, { acc: "direct:freight", dr: Number(x.transport) + Number(x.other_charges), cr: 0 },
      { acc: payAcc(x.payment_mode, b), dr: 0, cr: x.payment_mode === "credit" ? 0 : paid },
      { acc: x.supplier_id ? `supplier:${x.supplier_id}` : "creditor:other", dr: 0, cr: total - (x.payment_mode === "credit" ? 0 : paid) },
    ] });
  }
  // 4. payments to suppliers
  for (const x of await q(`SELECT sp.*, s.name AS sup FROM supplier_payments sp JOIN suppliers s ON s.id=sp.supplier_id WHERE sp.day BETWEEN ? AND ?`, [from, to])) {
    const b = x.branch_id === null ? null : Number(x.branch_id);
    push({ day: ds(x.day), vtype: "पेमेंट", ref: `पुरवठादाराला पेमेंट — ${x.sup}`, branchId: b, lines: [{ acc: `supplier:${x.supplier_id}`, dr: Number(x.amount), cr: 0 }, { acc: payAcc(x.payment_mode, b), dr: 0, cr: Number(x.amount) }] });
  }
  // 4b. what was already owed to a supplier when they were added. An «opening balance» voucher naming the supplier replaces it.
  for (const x of await q(
    `SELECT s.id, s.name, s.opening_balance, ${IST("s.created_at")} AS d FROM suppliers s
     WHERE s.opening_balance <> 0 AND ${IST("s.created_at")} BETWEEN ? AND ?
       AND NOT EXISTS (SELECT 1 FROM acc_voucher_lines l JOIN acc_vouchers v ON v.id=l.voucher_id WHERE v.is_deleted=0 AND v.kind='opening' AND l.account=CONCAT('supplier:', s.id))`, [from, to])) {
    const o = Number(x.opening_balance);
    push({ day: ds(x.d), vtype: OPENING, ref: `आधीची बाकी — ${x.name}`, branchId: null, lines: [{ acc: "opening:diff", dr: o, cr: 0 }, { acc: `supplier:${x.id}`, dr: 0, cr: o }] });
  }
  // 5. expenses (salary / उचल are saved as «staff» expenses too)
  for (const x of await q(`SELECT * FROM expenses WHERE is_deleted=0 AND day BETWEEN ? AND ?`, [from, to])) {
    const b = x.branch_id === null ? null : Number(x.branch_id);
    const label = EXPENSE_CATEGORIES[x.category as keyof typeof EXPENSE_CATEGORIES] ?? x.category;
    push({ day: ds(x.day), vtype: "पेमेंट", ref: `${label}${x.note ? ` — ${x.note}` : ""}`, branchId: b, lines: [{ acc: `exp:${x.category}`, dr: Number(x.amount), cr: 0 }, { acc: payAcc(x.payment_mode, b), dr: 0, cr: Number(x.amount) }] });
  }
  // 6. cash closing: the counted cash is the truth; the difference is booked as shortage / excess
  //    (the same goes for a morning opening that does not match the last count)
  const counts = (await loadClosings(from, to, null)).flatMap((c) => [
    { b: c.branchId, day: c.day, d: c.gap, what: "सकाळची रोख मागील मोजणीपेक्षा" }, { b: c.branchId, day: c.day, d: c.diff, what: "रोख बंद — तफावत" }]);
  for (const { b, day, d, what } of counts) {
    if (d === 0) continue;
    push({ day, vtype: "जर्नल", ref: `${what} ${d > 0 ? "जास्त" : "कमी"}`, branchId: b, lines: d < 0
      ? [{ acc: "exp:cashshort", dr: -d, cr: 0 }, { acc: `cash:${b}`, dr: 0, cr: -d }]
      : [{ acc: `cash:${b}`, dr: d, cr: 0 }, { acc: "income:cashover", dr: 0, cr: d }] });
  }
  // 7. khajur: the sale on the day it is delivered, the money on the day it came in. So an advance is owed to the
  //    customer until delivery, and a late payment is «येणे» until it arrives. Money given back is a negative payment.
  for (const x of await q(
    `SELECT id, customer_name, subtotal, delivery_charge, total, ${IST("delivered_at")} AS d FROM khajur_orders
     WHERE status='delivered' AND delivered_at IS NOT NULL AND ${IST("delivered_at")} BETWEEN ? AND ?`, [from, to])) {
    push({ day: ds(x.d), vtype: "विक्री", ref: `खजूर ऑर्डर #${x.id} — ${x.customer_name}`, branchId: null, lines: [
      { acc: "debtor:khajur", dr: Number(x.total), cr: 0 },
      { acc: "sales:khajur", dr: 0, cr: Number(x.subtotal) }, { acc: "income:delivery", dr: 0, cr: Number(x.delivery_charge) },
    ] });
  }
  const oldPaid = IST("COALESCE(o.paid_at, o.delivered_at, o.created_at)"); // orders paid before each payment was saved separately
  for (const x of await q(
    `SELECT p.order_id, o.customer_name, p.amount, p.mode, ${IST("p.paid_at")} AS d FROM khajur_payments p JOIN khajur_orders o ON o.id=p.order_id WHERE ${IST("p.paid_at")} BETWEEN ? AND ?
     UNION ALL
     SELECT o.id, o.customer_name, o.paid_amount - COALESCE(k.a,0), o.payment_mode, ${oldPaid} FROM khajur_orders o LEFT JOIN (SELECT order_id, SUM(amount) a FROM khajur_payments GROUP BY order_id) k ON k.order_id=o.id
     WHERE ABS(o.paid_amount - COALESCE(k.a,0)) > 0.004 AND ${oldPaid} BETWEEN ? AND ?`, [from, to, from, to])) {
    const a = Number(x.amount), acc = x.mode === "upi" ? "bank" : "cash:0";
    push({ day: ds(x.d), vtype: a > 0 ? "जमा" : "पेमेंट", ref: `खजूर ऑर्डर #${x.order_id} — ${x.customer_name}${a > 0 ? "" : " (पैसे परत)"}`, branchId: null, lines: a > 0
      ? [{ acc, dr: a, cr: 0 }, { acc: "debtor:khajur", dr: 0, cr: a }]
      : [{ acc: "debtor:khajur", dr: -a, cr: 0 }, { acc, dr: 0, cr: -a }] });
  }
  // 8. manual vouchers
  const KIND: Record<string, string> = { opening: OPENING, contra: "कॉन्ट्रा", capital: "भांडवल", drawings: "मालकाची उचल", payment: "पेमेंट", receipt: "जमा", journal: "जर्नल" };
  const vs = await q(`SELECT * FROM acc_vouchers WHERE is_deleted=0 AND day BETWEEN ? AND ? ORDER BY day, id`, [from, to]);
  if (vs.length) {
    const ls = await q(`SELECT * FROM acc_voucher_lines WHERE voucher_id IN (?) ORDER BY id`, [vs.map((v) => v.id)]);
    for (const v of vs) push({ day: ds(v.day), vtype: KIND[v.kind] ?? v.kind, ref: v.narration || KIND[v.kind] || "नोंद", branchId: v.branch_id === null ? null : Number(v.branch_id), voucherId: Number(v.id),
      lines: ls.filter((l) => l.voucher_id === v.id).map((l) => ({ acc: String(l.account), dr: Number(l.debit), cr: Number(l.credit) })) });
  }
  const order: Record<string, number> = { [OPENING]: 0, "विक्री": 1, "जमा": 2, "खरेदी": 3, "पेमेंट": 4, "कॉन्ट्रा": 5, "भांडवल": 6, "मालकाची उचल": 7, "जर्नल": 8 };
  return out.sort((a, b) => a.day.localeCompare(b.day) || (order[a.vtype] ?? 9) - (order[b.vtype] ?? 9));
}

const BEGIN = "2000-01-01";
const inBranch = (e: Entry, b: number | null) => b === null || e.branchId === b;
/** Sum debit / credit per account. */
function totals(entries: Entry[]) {
  const m = new Map<string, { dr: number; cr: number }>();
  for (const e of entries) for (const l of e.lines) { const t = m.get(l.acc) ?? { dr: 0, cr: 0 }; t.dr += l.dr; t.cr += l.cr; m.set(l.acc, t); }
  return m;
}

/* ------------------------------------------------------------------ stock valuation (for P&L and Balance Sheet) */
type StockPos = { kg: number; value: number; noCostKg: number };
type Rates = Map<string, number>;
const rateOf = (rates: Rates, branch: number, fish: number) => rates.get(`${branch}:${fish}`) ?? rates.get(`*:${fish}`) ?? null;

/** Transfers that were on the way at some point between two dates. `end` = the day the fish reached `endAt` (the receiver, or the sender again if cancelled). */
async function loadTransfers(from: string, to: string) {
  const [r] = await db().query<RowDataPacket[]>(
    `SELECT * FROM (
       SELECT t.from_branch_id AS b, ti.fish_id AS f, ti.qty_kg AS q, DATE_FORMAT(t.sent_day,'%Y-%m-%d') AS sent, IF(t.status='received', t.to_branch_id, t.from_branch_id) AS end_at,
         DATE_FORMAT(CASE t.status WHEN 'received' THEN t.received_day
           WHEN 'cancelled' THEN COALESCE((SELECT MAX(m.day) FROM stock_movements m WHERE m.branch_id=t.from_branch_id AND m.kind='transfer_in' AND m.reason LIKE CONCAT('हस्तांतरण #', t.id, ' रद्द%')), t.sent_day) END,'%Y-%m-%d') AS end_day
       FROM stock_transfers t JOIN stock_transfer_items ti ON ti.transfer_id=t.id WHERE t.sent_day<=?) x
     WHERE end_day IS NULL OR end_day>=?`, [to, from]);
  return r.map((x) => ({ branch: Number(x.b), fish: Number(x.f), kg: Number(x.q), sent: String(x.sent), endAt: Number(x.end_at), end: x.end_day === null ? null : String(x.end_day) }));
}
/** Value of fish sent (−) and received (+) by each "branch:fish" in a period. Both sides use the sender's purchase rate, so it cancels out for the company. */
async function transferValues(from: string, to: string, rates: Rates) {
  const m = new Map<string, number>();
  const add = (b: number, f: number, v: number) => m.set(`${b}:${f}`, (m.get(`${b}:${f}`) ?? 0) + v);
  for (const t of await loadTransfers(from, to)) {
    const v = t.kg * (rateOf(rates, t.branch, t.fish) ?? 0);
    if (t.sent >= from) add(t.branch, t.fish, -v);
    if (t.end !== null && t.end >= from && t.end <= to) add(t.endAt, t.fish, v);
  }
  return m;
}

/**
 * Fish left in each branch on a date, valued at the average purchase rate (last 180 days, branch first, then company).
 * For the whole company, fish on the way between two branches is counted too (it is in neither branch's own stock).
 */
export async function stockAt(date: string, branchId: number | null) {
  const q = async (sql: string, a: unknown[]) => (await db().query<RowDataPacket[]>(sql, a))[0];
  const left = await q(
    `SELECT s.branch_id, s.fish_id, COALESCE(s.closing_kg, s.opening_kg + s.added_kg + s.transfer_kg
        - (SELECT COALESCE(SUM(w.qty_kg),0) FROM wastage w WHERE w.branch_id=s.branch_id AND w.fish_id=s.fish_id AND w.day=s.day AND w.is_deleted=0)
        - (SELECT COALESCE(SUM(bi.qty_kg),0) FROM bill_items bi JOIN bills bl ON bl.id=bi.bill_id WHERE bl.branch_id=s.branch_id AND bi.fish_id=s.fish_id AND bl.bill_day=s.day AND bl.is_void=0)) AS kg
     FROM stock_days s JOIN (SELECT branch_id, fish_id, MAX(day) d FROM stock_days WHERE day<=?${branchId ? " AND branch_id=?" : ""} GROUP BY branch_id, fish_id) m
       ON m.branch_id=s.branch_id AND m.fish_id=s.fish_id AND m.d=s.day`, branchId ? [date, branchId] : [date]);
  const rates = await purchaseRates(date);
  const per = new Map<string, StockPos>();
  let kg = 0, value = 0, noCostKg = 0;
  for (const x of left) {
    const k = Math.max(0, Number(x.kg));
    if (k <= 0) continue;
    const rate = rateOf(rates, Number(x.branch_id), Number(x.fish_id));
    const v = rate === null ? 0 : k * rate;
    per.set(`${x.branch_id}:${x.fish_id}`, { kg: k, value: v, noCostKg: rate === null ? k : 0 });
    kg += k; value += v; if (rate === null) noCostKg += k;
  }
  let transitKg = 0;
  if (branchId === null) for (const t of await loadTransfers(date, date)) {
    if (t.end !== null && t.end <= date) continue;
    const rate = rateOf(rates, t.branch, t.fish);
    transitKg += t.kg; kg += t.kg; value += t.kg * (rate ?? 0); if (rate === null) noCostKg += t.kg;
  }
  return { kg, value: r2(value), noCostKg, transitKg, per, rates };
}
async function purchaseRates(date: string) {
  const [r] = await db().query<RowDataPacket[]>(
    `SELECT p.branch_id, pi.fish_id, SUM(pi.amount) a, SUM(pi.qty_kg) q FROM purchase_items pi JOIN purchases p ON p.id=pi.purchase_id
     WHERE p.status='received' AND p.day<=? AND p.day>? GROUP BY p.branch_id, pi.fish_id`, [date, addDays(date, -180)]);
  const m = new Map<string, number>();
  const all = new Map<number, { a: number; q: number }>();
  for (const x of r) {
    if (Number(x.q) > 0) m.set(`${x.branch_id}:${x.fish_id}`, Number(x.a) / Number(x.q));
    const t = all.get(Number(x.fish_id)) ?? { a: 0, q: 0 }; t.a += Number(x.a); t.q += Number(x.q); all.set(Number(x.fish_id), t);
  }
  for (const [f, t] of all) if (t.q > 0) m.set(`*:${f}`, t.a / t.q);
  return m;
}

/* ------------------------------------------------------------------ the books */
export type BookId = "daybook" | "cashbook" | "bankbook" | "ledger" | "trial" | "pnl" | "balance";
export const BOOKS: { id: BookId; title: string; en: string; desc: string }[] = [
  { id: "daybook", title: "रोजकीर्द", en: "Day Book", desc: "दिवसानुसार सर्व नोंदी — नावे / जमा" },
  { id: "cashbook", title: "रोख पुस्तक", en: "Cash Book", desc: "रोख आली, गेली आणि शिल्लक" },
  { id: "bankbook", title: "बँक पुस्तक", en: "Bank Book", desc: "UPI / बँकेतील जमा, पेमेंट आणि शिल्लक" },
  { id: "ledger", title: "खातेवही", en: "Ledger", desc: "कोणत्याही एका खात्याचा पूर्ण हिशोब" },
  { id: "trial", title: "तेरीज पत्रक", en: "Trial Balance", desc: "सर्व खात्यांची नावे-जमा शिल्लक" },
  { id: "pnl", title: "नफा-तोटा पत्रक", en: "Profit & Loss", desc: "विक्री − मालाची किंमत − खर्च = नफा; माशानुसार व शाखेनुसार नफा" },
  { id: "balance", title: "ताळेबंद", en: "Balance Sheet", desc: "देणी, भांडवल आणि मालमत्ता — एका दिवशी" },
];

export type BookReport = Report & { extra?: Report[]; warnings?: string[]; accounts?: { code: string; name: string }[]; selected?: string };
const COLS_STATEMENT = [
  { key: "day", label: "तारीख", kind: "date" as const }, { key: "vtype", label: "प्रकार", kind: "text" as const }, { key: "ref", label: "तपशील", kind: "text" as const },
  { key: "against", label: "विरुद्ध खाते", kind: "text" as const }, { key: "dr", label: "नावे (Dr)", kind: "inr" as const }, { key: "cr", label: "जमा (Cr)", kind: "inr" as const }, { key: "bal", label: "शिल्लक", kind: "text" as const },
];
const fmtBal = (n: number) => `₹${Math.abs(Math.round(n)).toLocaleString("en-IN")} ${n >= 0 ? "नावे" : "जमा"}`;
const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** Statement of one or more accounts (Cash Book, Bank Book, Ledger). */
async function statement(id: BookId, title: string, match: (acc: string) => boolean, from: string, to: string, branchId: number | null, ctx: Ctx): Promise<BookReport> {
  const before = (await loadEntries(BEGIN, addDays(from, -1))).filter((e) => inBranch(e, branchId));
  const within = (await loadEntries(from, to)).filter((e) => inBranch(e, branchId));
  const sum = (es: Entry[]) => es.reduce((a, e) => a + e.lines.filter((l) => match(l.acc)).reduce((s, l) => s + l.dr - l.cr, 0), 0);
  const open = sum(before);
  let bal = open, dr = 0, cr = 0;
  const rows: BookReport["rows"] = [{ day: from, vtype: "", ref: "सुरुवातीची शिल्लक (Opening)", against: "", dr: null, cr: null, bal: fmtBal(open), _style: "sub" }];
  for (const e of within) {
    const mine = e.lines.filter((l) => match(l.acc));
    if (!mine.length) continue;
    const d = mine.reduce((a, l) => a + l.dr, 0), c = mine.reduce((a, l) => a + l.cr, 0);
    if (Math.abs(d - c) < 0.005 && d === 0) continue;
    bal += d - c; dr += d; cr += c;
    const other = [...new Set(e.lines.filter((l) => !match(l.acc)).map((l) => accMeta(l.acc, ctx).name))].join(", ");
    rows.push({ day: e.day, vtype: e.vtype, ref: e.ref, against: other || "—", dr: d || null, cr: c || null, bal: fmtBal(bal) });
  }
  rows.push({ day: to, vtype: "", ref: "अखेरची शिल्लक (Closing)", against: "", dr: null, cr: null, bal: fmtBal(bal), _style: "total" });
  return {
    id: `book_${id}`, title, columns: COLS_STATEMENT, rows, totals: { ref: "या काळातील एकूण", dr, cr },
    summary: [{ label: "सुरुवातीची शिल्लक", value: fmtBal(open) }, { label: "नावे (आले)", value: money(dr) }, { label: "जमा (गेले)", value: money(cr) }, { label: "अखेरची शिल्लक", value: fmtBal(bal) }],
    warnings: bal < -0.5 && (id === "cashbook" || id === "bankbook") ? ["शिल्लक उणे (−) दिसते आहे — याचा अर्थ सुरुवातीची शिल्लक भरलेली नाही. «नोंदी» मध्ये «सुरुवातीची शिल्लक» नोंदवा."] : [],
  };
}

export async function runBook(id: BookId, from: string, to: string, branchId: number | null, acc?: string): Promise<BookReport> {
  const ctx = await loadCtx();
  const meta = BOOKS.find((b) => b.id === id)!;
  const title = `${meta.title} (${meta.en})`;

  if (id === "cashbook") return statement(id, title, (a) => (branchId === null ? a.startsWith("cash:") : a === `cash:${branchId}`), from, to, null, ctx);
  if (id === "bankbook") return statement(id, title, (a) => a === "bank", from, to, branchId, ctx);
  if (id === "ledger") {
    const all = totals(await loadEntries(BEGIN, to));
    const accounts = [...all.keys()].map((code) => ({ code, name: accMeta(code, ctx).name })).sort((a, b) => a.name.localeCompare(b.name, "mr"));
    const code = acc && accounts.some((a) => a.code === acc) ? acc : accounts.find((a) => a.code.startsWith("cash:"))?.code ?? accounts[0]?.code ?? "bank";
    const r = await statement(id, `${title} — ${accMeta(code, ctx).name}`, (a) => a === code, from, to, branchId, ctx);
    return { ...r, accounts, selected: code };
  }

  if (id === "daybook") {
    const es = (await loadEntries(from, to)).filter((e) => inBranch(e, branchId));
    const rows: BookReport["rows"] = [];
    let dr = 0, cr = 0;
    for (const e of es) e.lines.forEach((l, i) => {
      rows.push({ day: i === 0 ? e.day : "", vtype: i === 0 ? e.vtype : "", ref: i === 0 ? e.ref : "", acc: accMeta(l.acc, ctx).name, dr: l.dr || null, cr: l.cr || null, _style: i === 0 ? "first" : "" });
      dr += l.dr; cr += l.cr;
    });
    return {
      id: "book_daybook", title, rows, totals: { ref: "एकूण", dr, cr },
      columns: [{ key: "day", label: "तारीख", kind: "date" }, { key: "vtype", label: "प्रकार", kind: "text" }, { key: "ref", label: "तपशील", kind: "text" }, { key: "acc", label: "खाते", kind: "text" }, { key: "dr", label: "नावे (Dr)", kind: "inr" }, { key: "cr", label: "जमा (Cr)", kind: "inr" }],
      summary: [{ label: "नोंदी", value: String(es.length) }, { label: "एकूण नावे", value: money(dr) }, { label: "एकूण जमा", value: money(cr) }, { label: "जुळते?", value: Math.abs(dr - cr) < 1 ? "होय ✓" : "नाही" }],
    };
  }

  if (id === "trial") {
    const open = totals((await loadEntries(BEGIN, addDays(from, -1))).filter((e) => inBranch(e, branchId)));
    const per = totals((await loadEntries(from, to)).filter((e) => inBranch(e, branchId)));
    const codes = [...new Set([...open.keys(), ...per.keys()])];
    const SEC_ORDER: Section[] = ["capital", "creditors", "other_liab", "cash", "bank", "debtors", "other_asset", "sales", "other_income", "purchase", "direct", "indirect"];
    const SEC_NAME: Record<Section, string> = { capital: "भांडवल", creditors: "देणी (पुरवठादार)", other_liab: "इतर देणी", cash: "रोख", bank: "बँक", debtors: "येणी", other_asset: "इतर मालमत्ता", sales: "विक्री", other_income: "इतर उत्पन्न", purchase: "खरेदी", direct: "थेट खर्च", indirect: "अप्रत्यक्ष खर्च" };
    const list = codes.map((c) => {
      const m = accMeta(c, ctx); const o = open.get(c) ?? { dr: 0, cr: 0 }; const p = per.get(c) ?? { dr: 0, cr: 0 };
      const ob = o.dr - o.cr, cb = ob + p.dr - p.cr;
      return { c, m, ob, p, cb };
    }).filter((x) => Math.abs(x.ob) > 0.004 || x.p.dr > 0.004 || x.p.cr > 0.004)
      .sort((a, b) => SEC_ORDER.indexOf(a.m.section) - SEC_ORDER.indexOf(b.m.section) || a.m.name.localeCompare(b.m.name, "mr"));
    const t = { odr: 0, ocr: 0, dr: 0, cr: 0, cdr: 0, ccr: 0 };
    const rows = list.map((x) => {
      const row = { acc: x.m.name, grp: SEC_NAME[x.m.section], odr: x.ob > 0 ? x.ob : null, ocr: x.ob < 0 ? -x.ob : null, dr: x.p.dr || null, cr: x.p.cr || null, cdr: x.cb > 0 ? x.cb : null, ccr: x.cb < 0 ? -x.cb : null };
      t.odr += row.odr ?? 0; t.ocr += row.ocr ?? 0; t.dr += row.dr ?? 0; t.cr += row.cr ?? 0; t.cdr += row.cdr ?? 0; t.ccr += row.ccr ?? 0;
      return row;
    });
    return {
      id: "book_trial", title, rows, totals: { acc: "एकूण", ...t },
      columns: [{ key: "acc", label: "खाते", kind: "text" }, { key: "grp", label: "गट", kind: "text" }, { key: "odr", label: "सुरुवात नावे", kind: "inr" }, { key: "ocr", label: "सुरुवात जमा", kind: "inr" }, { key: "dr", label: "नावे (काळात)", kind: "inr" }, { key: "cr", label: "जमा (काळात)", kind: "inr" }, { key: "cdr", label: "अखेर नावे", kind: "inr" }, { key: "ccr", label: "अखेर जमा", kind: "inr" }],
      summary: [{ label: "खाती", value: String(rows.length) }, { label: "अखेर नावे", value: money(t.cdr) }, { label: "अखेर जमा", value: money(t.ccr) }, { label: "तेरीज जुळते?", value: Math.abs(t.cdr - t.ccr) < 1 ? "होय ✓" : `नाही (फरक ${money(t.cdr - t.ccr)})` }],
      warnings: ["तेरीज पत्रकात मासळीचा स्टॉक दाखवत नाही (तो हिशोबाच्या नोंदीतून नाही तर स्टॉक मोजणीतून येतो). तो नफा-तोटा पत्रक व ताळेबंदात दिसतो."],
    };
  }

  if (id === "pnl") return profitAndLoss(from, to, branchId, ctx, title);
  return balanceSheet(to, ctx, title);
}

/* ------------------------------------------------------------------ Profit & Loss */
async function profitAndLoss(from: string, to: string, branchId: number | null, ctx: Ctx, title: string): Promise<BookReport> {
  const es = (await loadEntries(from, to)).filter((e) => inBranch(e, branchId));
  const t = totals(es);
  const bySection = (sec: Section) => [...t.entries()].map(([c, v]) => ({ c, m: accMeta(c, ctx), v })).filter((x) => x.m.section === sec)
    .map((x) => ({ name: x.m.name, amt: natural(x.m.grp, x.v.dr, x.v.cr) })).filter((x) => Math.abs(x.amt) > 0.004);
  const [openStock, closeStock] = await Promise.all([stockAt(addDays(from, -1), branchId), stockAt(to, branchId)]);
  const sales = bySection("sales"), purchases = bySection("purchase"), direct = bySection("direct"), otherInc = bySection("other_income"), indirect = bySection("indirect");
  const S = (l: { amt: number }[]) => l.reduce((a, x) => a + x.amt, 0);
  const totalSales = S(sales);
  const moved = await transferValues(from, to, closeStock.rates);
  // One branch: fish it received is part of its cost, fish it sent is not. For the company this is zero.
  const transfers = branchId === null ? 0 : r2([...moved].filter(([k]) => k.startsWith(`${branchId}:`)).reduce((a, [, v]) => a + v, 0));
  const cogs = openStock.value + S(purchases) + S(direct) + transfers - closeStock.value;
  const gross = totalSales - cogs;
  const net = gross + S(otherInc) - S(indirect);

  const rows: BookReport["rows"] = [];
  const row = (label: string, amount: number | null, style = "", note = "") => rows.push({ label, amount, note, _style: style });
  row("व्यापार खाते (Trading Account)", null, "head");
  for (const x of sales) row(`  ${x.name}`, x.amt);
  row("एकूण विक्री", totalSales, "sub");
  row("विकलेल्या मालाची किंमत (Cost of Goods Sold)", null, "head");
  row("  सुरुवातीचा स्टॉक", openStock.value, "", `${openStock.kg.toFixed(1)} kg`);
  for (const x of purchases) row(`  + ${x.name}`, x.amt);
  for (const x of direct) row(`  + ${x.name}`, x.amt);
  if (Math.abs(transfers) > 0.004) row(transfers > 0 ? "  + दुसऱ्या शाखेकडून आलेला माल" : "  − दुसऱ्या शाखेला पाठवलेला माल", transfers);
  row("  − अखेरचा स्टॉक", -closeStock.value, "", `${closeStock.kg.toFixed(1)} kg${closeStock.transitKg > 0 ? ` (वाटेत ${closeStock.transitKg.toFixed(1)} kg)` : ""}`);
  row("एकूण मालाची किंमत", cogs, "sub");
  row(gross >= 0 ? "ढोबळ नफा (Gross Profit)" : "ढोबळ तोटा (Gross Loss)", gross, "total", totalSales > 0 ? `${((gross / totalSales) * 100).toFixed(1)}%` : "");
  if (otherInc.length) { row("इतर उत्पन्न", null, "head"); for (const x of otherInc) row(`  ${x.name}`, x.amt); }
  row("अप्रत्यक्ष खर्च (Expenses)", null, "head");
  for (const x of indirect) row(`  ${x.name}`, -x.amt);
  row("एकूण खर्च", -S(indirect), "sub");
  row(net >= 0 ? "निव्वळ नफा (Net Profit)" : "निव्वळ तोटा (Net Loss)", net, "grand", totalSales > 0 ? `${((net / totalSales) * 100).toFixed(1)}%` : "");

  const fish = await fishProfit(from, to, branchId, ctx, openStock, closeStock, moved);
  const warnings: string[] = [];
  if (closeStock.noCostKg + openStock.noCostKg > 0) warnings.push(`${(closeStock.noCostKg + openStock.noCostKg).toFixed(1)} kg स्टॉकचा खरेदी भाव माहीत नाही (खरेदी नोंद नाही) — तो ₹0 धरला आहे.`);
  if (fish.noPurchaseKg > 0.5) warnings.push(`${fish.noPurchaseKg.toFixed(1)} kg माल «नवीन आवक» म्हणून आला पण «खरेदी» मध्ये नोंदवला नाही — त्याची किंमत खर्चात नाही, म्हणून नफा जास्त दिसू शकतो. माल आल्यावर «खरेदी» मधून नोंदवा.`);
  if (branchId) warnings.push("एका शाखेचा नफा: मुख्य कार्यालयाचे (शाखा नमूद नसलेले) खर्च आणि खजूर यात येत नाहीत.");
  return {
    id: "book_pnl", title, rows, warnings,
    columns: [{ key: "label", label: "तपशील", kind: "text" }, { key: "amount", label: "रक्कम (₹)", kind: "inr" }, { key: "note", label: "", kind: "text" }],
    summary: [{ label: "एकूण विक्री", value: money(totalSales) }, { label: "ढोबळ नफा", value: money(gross) }, { label: "खर्च", value: money(S(indirect)) }, { label: net >= 0 ? "निव्वळ नफा" : "निव्वळ तोटा", value: money(net) }],
    extra: [fish.report],
  };
}

/** Profit per fish per branch: sales − (opening stock + purchases ± transfers − closing stock). */
async function fishProfit(from: string, to: string, branchId: number | null, ctx: Ctx, open: Awaited<ReturnType<typeof stockAt>>, close: Awaited<ReturnType<typeof stockAt>>, moved: Map<string, number>) {
  const bw = branchId ? " AND sd.branch_id=?" : "";
  const a = (x: unknown[] = []) => [from, to, ...(branchId ? [branchId] : []), ...x];
  const [sales] = await db().query<RowDataPacket[]>(
    `SELECT sd.branch_id, sd.fish_id, f.name_mr, SUM(${SOLD}) kg, SUM(${SALES}) amt, SUM(COALESCE(w.q,0)) waste, SUM(sd.added_kg) added
     FROM stock_days sd JOIN fish_items f ON f.id=sd.fish_id
       LEFT JOIN (SELECT branch_id, fish_id, day, SUM(qty_kg) AS q FROM wastage WHERE is_deleted=0 GROUP BY branch_id, fish_id, day) w ON w.branch_id=sd.branch_id AND w.fish_id=sd.fish_id AND w.day=sd.day${SALES_JOINS}
     WHERE sd.day BETWEEN ? AND ?${bw} GROUP BY sd.branch_id, sd.fish_id, f.name_mr`, a());
  const [pur] = await db().query<RowDataPacket[]>(
    `SELECT p.branch_id, pi.fish_id, SUM(pi.amount) amt, SUM(pi.qty_kg) kg FROM purchase_items pi JOIN purchases p ON p.id=pi.purchase_id
     WHERE p.status='received' AND p.day BETWEEN ? AND ?${branchId ? " AND p.branch_id=?" : ""} GROUP BY p.branch_id, pi.fish_id`, a());
  const [names] = await db().query<RowDataPacket[]>("SELECT id, name_mr FROM fish_items");
  const fishName = new Map(names.map((n) => [Number(n.id), String(n.name_mr)]));
  const keys = new Set<string>([...sales.map((s) => `${s.branch_id}:${s.fish_id}`), ...pur.map((p) => `${p.branch_id}:${p.fish_id}`), ...open.per.keys(), ...close.per.keys()]);
  let noPurchaseKg = 0;
  const list = [...keys].map((k) => {
    const [b, f] = k.split(":").map(Number);
    const s = sales.find((x) => Number(x.branch_id) === b && Number(x.fish_id) === f);
    const p = pur.find((x) => Number(x.branch_id) === b && Number(x.fish_id) === f);
    const ov = open.per.get(k)?.value ?? 0, cv = close.per.get(k)?.value ?? 0;
    const trv = moved.get(k) ?? 0;
    const pa = Number(p?.amt ?? 0);
    const cogs = ov + pa + trv - cv;
    const amt = Number(s?.amt ?? 0);
    noPurchaseKg += Math.max(0, Number(s?.added ?? 0) - Number(p?.kg ?? 0));
    return { b, branch: ctx.branches.get(b) ?? String(b), fish: fishName.get(f) ?? String(f), kg: Number(s?.kg ?? 0), waste: Number(s?.waste ?? 0), amt, pa, ov, trv, cv, cogs, gp: amt - cogs };
  }).filter((x) => x.amt > 0.004 || x.pa > 0.004 || x.ov > 0.004 || x.cv > 0.004 || Math.abs(x.trv) > 0.004).sort((x, y) => x.b - y.b || y.gp - x.gp);

  const rows: BookReport["rows"] = [];
  const pct = (gp: number, amt: number) => (amt > 0 ? `${((gp / amt) * 100).toFixed(1)}%` : "—");
  const T = { kg: 0, waste: 0, amt: 0, pa: 0, ov: 0, trv: 0, cv: 0, cogs: 0, gp: 0 };
  for (const b of [...new Set(list.map((x) => x.b))]) {
    const part = list.filter((x) => x.b === b);
    const bt = { kg: 0, waste: 0, amt: 0, pa: 0, ov: 0, trv: 0, cv: 0, cogs: 0, gp: 0 };
    for (const x of part) {
      rows.push({ branch: x.branch, fish: x.fish, kg: x.kg, waste: x.waste || null, amt: x.amt, ov: x.ov || null, pa: x.pa || null, trv: Math.abs(x.trv) > 0.5 ? x.trv : null, cv: x.cv || null, cogs: x.cogs, gp: x.gp, pct: pct(x.gp, x.amt) });
      (Object.keys(bt) as (keyof typeof bt)[]).forEach((k) => { bt[k] += x[k]; T[k] += x[k]; });
    }
    if (!branchId) rows.push({ branch: `${ctx.branches.get(b) ?? b} — एकूण`, fish: "", ...bt, pct: pct(bt.gp, bt.amt), _style: "sub" });
  }
  return {
    noPurchaseKg,
    report: {
      id: "book_pnl_fish", title: "माशानुसार व शाखेनुसार नफा", rows, totals: { branch: "सर्व एकूण", ...T, pct: pct(T.gp, T.amt) }, summary: [],
      columns: [{ key: "branch", label: "शाखा", kind: "text" }, { key: "fish", label: "मासा", kind: "text" }, { key: "kg", label: "विकले (kg)", kind: "kg" }, { key: "waste", label: "वाया (kg)", kind: "kg" }, { key: "amt", label: "विक्री", kind: "inr" }, { key: "ov", label: "सुरुवातीचा स्टॉक", kind: "inr" }, { key: "pa", label: "खरेदी", kind: "inr" }, { key: "trv", label: "हस्तांतरण ±", kind: "inr" }, { key: "cv", label: "अखेरचा स्टॉक", kind: "inr" }, { key: "cogs", label: "मालाची किंमत", kind: "inr" }, { key: "gp", label: "ढोबळ नफा", kind: "inr" }, { key: "pct", label: "नफा %", kind: "text" }],
    } as Report,
  };
}

/* ------------------------------------------------------------------ Balance Sheet */
async function balanceSheet(asOn: string, ctx: Ctx, title: string): Promise<BookReport> {
  const entries = await loadEntries(BEGIN, asOn);
  const t = totals(entries);
  const stock = await stockAt(asOn, null);
  const items = [...t.entries()].map(([c, v]) => { const m = accMeta(c, ctx); return { c, m, bal: natural(m.grp, v.dr, v.cr) }; }).filter((x) => Math.abs(x.bal) > 0.004);
  const of = (secs: Section[]) => items.filter((x) => secs.includes(x.m.section)).sort((a, b) => a.m.name.localeCompare(b.m.name, "mr"));
  // profit to date = all income − all expenses + stock in hand (opening stock of the books is nil)
  const profit = items.filter((x) => x.m.grp === "income").reduce((a, x) => a + x.bal, 0) - items.filter((x) => x.m.grp === "expense").reduce((a, x) => a + x.bal, 0) + stock.value;

  const rows: BookReport["rows"] = [];
  const row = (label: string, amount: number | null, style = "") => rows.push({ label, amount, _style: style });
  const cap = of(["capital"]);
  row("भांडवल व देणी (Capital & Liabilities)", null, "head");
  row("भांडवल (Capital)", null, "sub2");
  for (const x of cap) row(`  ${x.m.name}`, x.bal);
  row(`  ${profit >= 0 ? "नफा" : "तोटा"} (नफा-तोटा खाते, आजपर्यंत)`, profit);
  const capTotal = cap.reduce((a, x) => a + x.bal, 0) + profit;
  row("एकूण भांडवल", capTotal, "sub");
  const liab = of(["creditors", "other_liab"]);
  row("देणी (Liabilities)", null, "sub2");
  for (const x of liab) row(`  ${x.m.name}`, x.bal);
  const liabTotal = liab.reduce((a, x) => a + x.bal, 0);
  row("एकूण देणी", liabTotal, "sub");
  row("एकूण भांडवल व देणी", capTotal + liabTotal, "grand");

  row("मालमत्ता (Assets)", null, "head");
  const assets = of(["cash", "bank", "debtors", "other_asset"]);
  for (const x of assets) row(`  ${x.m.name}`, x.bal);
  row(`  मासळीचा स्टॉक (${stock.kg.toFixed(1)} kg${stock.transitKg > 0 ? `, त्यातील वाटेत ${stock.transitKg.toFixed(1)} kg` : ""}, खरेदी भावाने)`, stock.value);
  const assetTotal = assets.reduce((a, x) => a + x.bal, 0) + stock.value;
  row("एकूण मालमत्ता", assetTotal, "grand");

  const diff = assetTotal - (capTotal + liabTotal);
  const warnings: string[] = [];
  if (Math.abs(diff) > 1) warnings.push(`ताळेबंद ${money(Math.abs(diff))} ने जुळत नाही — एखादी हाताने केलेली नोंद तपासा.`);
  if (assets.some((x) => x.m.section === "cash" && x.bal < -0.5) || assets.some((x) => x.m.section === "bank" && x.bal < -0.5)) warnings.push("रोख / बँक शिल्लक उणे (−) आहे — Tally मधील सुरुवातीची शिल्लक «नोंदी» मध्ये भरल्यावर हे बरोबर होईल.");
  if (stock.noCostKg > 0.5) warnings.push(`${stock.noCostKg.toFixed(1)} kg मासळीचा खरेदी भाव माहीत नाही (हा माल «खरेदी» मधून नोंदवलेला नाही), म्हणून तो ₹0 धरला आहे. माल आल्यावर «खरेदी» मधून नोंदवा म्हणजे स्टॉकची खरी किंमत दिसेल.`);
  if (!cap.some((x) => x.c !== "opening:diff") && !entries.some((e) => e.voucherId && e.vtype === OPENING)) warnings.push("भांडवल / सुरुवातीची शिल्लक अजून भरलेली नाही. Tally मधील शेवटच्या दिवसाची शिल्लक «नोंदी → सुरुवातीची शिल्लक» मध्ये भरा.");
  return {
    id: "book_balance", title: `${title} — ${asOn.split("-").reverse().join("/")} रोजी`, rows, warnings,
    columns: [{ key: "label", label: "तपशील", kind: "text" }, { key: "amount", label: "रक्कम (₹)", kind: "inr" }],
    summary: [{ label: "एकूण मालमत्ता", value: money(assetTotal) }, { label: "एकूण भांडवल व देणी", value: money(capTotal + liabTotal) }, { label: "जुळते?", value: Math.abs(diff) <= 1 ? "होय ✓" : "नाही" }],
  };
}
