import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { SALES, SALES_JOINS, SOLD } from "@/lib/salesSql";
import { EXPENSE_CATEGORIES } from "@/app/admin/(panel)/expenses/categories";
import type { Report } from "@/lib/reports";

/**
 * हिशोब वह्या — double-entry books built automatically from what the shop already records.
 *
 * Nothing is typed twice: every bill, purchase, supplier payment, expense (incl. salary / उचल), cash-closing
 * difference and delivered khajur order is turned into a balanced journal entry on the fly. Only things the
 * software cannot know (opening balances, bank deposits, owner's capital / drawings, bank charges, loans…)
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
const IST = (col: string) => `DATE(CONVERT_TZ(${col}, @@session.time_zone, '+05:30'))`;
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
const payAcc = (mode: string, branchId: number | null) => (mode === "cash" ? `cash:${branchId ?? 0}` : "bank");

/** Every balanced entry between two dates (inclusive), oldest first. */
export async function loadEntries(from: string, to: string): Promise<Entry[]> {
  const q = async (sql: string, a: unknown[]) => (await db().query<RowDataPacket[]>(sql, a))[0];
  const out: Entry[] = [];
  const push = (e: Entry) => { e.lines = e.lines.filter((l) => Math.abs(l.dr) > 0.004 || Math.abs(l.cr) > 0.004).map((l) => ({ acc: l.acc, dr: r2(l.dr), cr: r2(l.cr) })); if (e.lines.length) out.push(e); };

  // 1. counter bills, one entry per branch per day
  for (const x of await q(
    `SELECT branch_id, bill_day AS d, COUNT(*) n, SUM(total) total, SUM(cash_amount) cash, SUM(upi_amount + other_amount) bank,
            SUM(CASE WHEN paid_at IS NULL THEN total ELSE 0 END) unpaid
     FROM bills WHERE is_void=0 AND bill_day BETWEEN ? AND ? GROUP BY branch_id, bill_day`, [from, to])) {
    const b = Number(x.branch_id);
    push({ day: ds(x.d), vtype: "विक्री", ref: `काउंटर विक्री — ${x.n} बिले`, branchId: b, lines: [
      { acc: `cash:${b}`, dr: Number(x.cash), cr: 0 }, { acc: "bank", dr: Number(x.bank), cr: 0 },
      { acc: `debtor:counter:${b}`, dr: Number(x.unpaid), cr: 0 }, { acc: "sales:fish", dr: 0, cr: Number(x.total) },
    ] });
  }
  // 2. days a branch did not bill: sales come from the closing stock count (same rule as every sales report)
  for (const x of await q(
    `SELECT sd.branch_id, sd.day AS d, SUM(${SALES}) amt FROM stock_days sd
       LEFT JOIN (SELECT branch_id, fish_id, day, SUM(qty_kg) AS q FROM wastage WHERE is_deleted=0 GROUP BY branch_id, fish_id, day) w
         ON w.branch_id=sd.branch_id AND w.fish_id=sd.fish_id AND w.day=sd.day${SALES_JOINS}
     WHERE sd.day BETWEEN ? AND ? AND bd.day IS NULL AND sd.closing_kg IS NOT NULL GROUP BY sd.branch_id, sd.day HAVING amt > 0`, [from, to])) {
    const b = Number(x.branch_id);
    push({ day: ds(x.d), vtype: "विक्री", ref: "विक्री (क्लोजिंग स्टॉकवरून, बिल नाही)", branchId: b, lines: [{ acc: `cash:${b}`, dr: Number(x.amt), cr: 0 }, { acc: "sales:fish", dr: 0, cr: Number(x.amt) }] });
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
  // 5. expenses (salary / उचल are saved as «staff» expenses too)
  for (const x of await q(`SELECT * FROM expenses WHERE is_deleted=0 AND day BETWEEN ? AND ?`, [from, to])) {
    const b = x.branch_id === null ? null : Number(x.branch_id);
    const label = EXPENSE_CATEGORIES[x.category as keyof typeof EXPENSE_CATEGORIES] ?? x.category;
    push({ day: ds(x.day), vtype: "पेमेंट", ref: `${label}${x.note ? ` — ${x.note}` : ""}`, branchId: b, lines: [{ acc: `exp:${x.category}`, dr: Number(x.amount), cr: 0 }, { acc: payAcc(x.payment_mode, b), dr: 0, cr: Number(x.amount) }] });
  }
  // 6. cash closing: the counted cash is the truth; the difference is booked as shortage / excess
  for (const x of await q(`SELECT branch_id, day, difference FROM cash_closings WHERE day BETWEEN ? AND ? AND difference <> 0`, [from, to])) {
    const b = Number(x.branch_id), d = Number(x.difference);
    push({ day: ds(x.day), vtype: "जर्नल", ref: `रोख बंद — तफावत ${d > 0 ? "जास्त" : "कमी"}`, branchId: b, lines: d < 0
      ? [{ acc: "exp:cashshort", dr: -d, cr: 0 }, { acc: `cash:${b}`, dr: 0, cr: -d }]
      : [{ acc: `cash:${b}`, dr: d, cr: 0 }, { acc: "income:cashover", dr: 0, cr: d }] });
  }
  // 7. khajur orders, when delivered
  for (const x of await q(
    `SELECT id, customer_name, subtotal, delivery_charge, total, paid_amount, payment_mode, ${IST("delivered_at")} AS d FROM khajur_orders
     WHERE status='delivered' AND delivered_at IS NOT NULL AND ${IST("delivered_at")} BETWEEN ? AND ?`, [from, to])) {
    const paid = Number(x.paid_amount);
    push({ day: ds(x.d), vtype: "विक्री", ref: `खजूर ऑर्डर #${x.id} — ${x.customer_name}`, branchId: null, lines: [
      { acc: x.payment_mode === "upi" ? "bank" : "cash:0", dr: paid, cr: 0 }, { acc: "debtor:khajur", dr: Number(x.total) - paid, cr: 0 },
      { acc: "sales:khajur", dr: 0, cr: Number(x.subtotal) }, { acc: "income:delivery", dr: 0, cr: Number(x.delivery_charge) },
    ] });
  }
  // 8. manual vouchers
  const KIND: Record<string, string> = { opening: "सुरुवातीची शिल्लक", contra: "कॉन्ट्रा", capital: "भांडवल", drawings: "मालकाची उचल", payment: "पेमेंट", receipt: "जमा", journal: "जर्नल" };
  const vs = await q(`SELECT * FROM acc_vouchers WHERE is_deleted=0 AND day BETWEEN ? AND ? ORDER BY day, id`, [from, to]);
  if (vs.length) {
    const ls = await q(`SELECT * FROM acc_voucher_lines WHERE voucher_id IN (?) ORDER BY id`, [vs.map((v) => v.id)]);
    for (const v of vs) push({ day: ds(v.day), vtype: KIND[v.kind] ?? v.kind, ref: v.narration || KIND[v.kind] || "नोंद", branchId: v.branch_id === null ? null : Number(v.branch_id), voucherId: Number(v.id),
      lines: ls.filter((l) => l.voucher_id === v.id).map((l) => ({ acc: String(l.account), dr: Number(l.debit), cr: Number(l.credit) })) });
  }
  const order: Record<string, number> = { "सुरुवातीची शिल्लक": 0, "विक्री": 1, "जमा": 2, "खरेदी": 3, "पेमेंट": 4, "कॉन्ट्रा": 5, "भांडवल": 6, "मालकाची उचल": 7, "जर्नल": 8 };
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
/** Fish left in each branch on a date, valued at the average purchase rate (last 180 days, branch first, then company). */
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
    const rate = rates.get(`${x.branch_id}:${x.fish_id}`) ?? rates.get(`*:${x.fish_id}`) ?? null;
    const v = rate === null ? 0 : k * rate;
    per.set(`${x.branch_id}:${x.fish_id}`, { kg: k, value: v, noCostKg: rate === null ? k : 0 });
    kg += k; value += v; if (rate === null) noCostKg += k;
  }
  return { kg, value: r2(value), noCostKg, per, rates };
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
  const cogs = openStock.value + S(purchases) + S(direct) - closeStock.value;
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
  row("  − अखेरचा स्टॉक", -closeStock.value, "", `${closeStock.kg.toFixed(1)} kg`);
  row("एकूण मालाची किंमत", cogs, "sub");
  row(gross >= 0 ? "ढोबळ नफा (Gross Profit)" : "ढोबळ तोटा (Gross Loss)", gross, "total", totalSales > 0 ? `${((gross / totalSales) * 100).toFixed(1)}%` : "");
  if (otherInc.length) { row("इतर उत्पन्न", null, "head"); for (const x of otherInc) row(`  ${x.name}`, x.amt); }
  row("अप्रत्यक्ष खर्च (Expenses)", null, "head");
  for (const x of indirect) row(`  ${x.name}`, -x.amt);
  row("एकूण खर्च", -S(indirect), "sub");
  row(net >= 0 ? "निव्वळ नफा (Net Profit)" : "निव्वळ तोटा (Net Loss)", net, "grand", totalSales > 0 ? `${((net / totalSales) * 100).toFixed(1)}%` : "");

  const fish = await fishProfit(from, to, branchId, ctx, openStock, closeStock);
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
async function fishProfit(from: string, to: string, branchId: number | null, ctx: Ctx, open: Awaited<ReturnType<typeof stockAt>>, close: Awaited<ReturnType<typeof stockAt>>) {
  const bw = branchId ? " AND sd.branch_id=?" : "";
  const a = (x: unknown[] = []) => [from, to, ...(branchId ? [branchId] : []), ...x];
  const [sales] = await db().query<RowDataPacket[]>(
    `SELECT sd.branch_id, sd.fish_id, f.name_mr, SUM(${SOLD}) kg, SUM(${SALES}) amt, SUM(COALESCE(w.q,0)) waste, SUM(sd.transfer_kg) tr, SUM(sd.added_kg) added
     FROM stock_days sd JOIN fish_items f ON f.id=sd.fish_id
       LEFT JOIN (SELECT branch_id, fish_id, day, SUM(qty_kg) AS q FROM wastage WHERE is_deleted=0 GROUP BY branch_id, fish_id, day) w ON w.branch_id=sd.branch_id AND w.fish_id=sd.fish_id AND w.day=sd.day${SALES_JOINS}
     WHERE sd.day BETWEEN ? AND ?${bw} GROUP BY sd.branch_id, sd.fish_id, f.name_mr`, a());
  const [pur] = await db().query<RowDataPacket[]>(
    `SELECT p.branch_id, pi.fish_id, SUM(pi.amount) amt, SUM(pi.qty_kg) kg FROM purchase_items pi JOIN purchases p ON p.id=pi.purchase_id
     WHERE p.status='received' AND p.day BETWEEN ? AND ?${branchId ? " AND p.branch_id=?" : ""} GROUP BY p.branch_id, pi.fish_id`, a());
  const [names] = await db().query<RowDataPacket[]>("SELECT id, name_mr FROM fish_items");
  const fishName = new Map(names.map((n) => [Number(n.id), String(n.name_mr)]));
  const keys = new Set<string>([...sales.map((s) => `${s.branch_id}:${s.fish_id}`), ...pur.map((p) => `${p.branch_id}:${p.fish_id}`), ...open.per.keys(), ...close.per.keys()]);
  const rate = (k: string) => close.rates.get(k) ?? close.rates.get(`*:${k.split(":")[1]}`) ?? open.rates.get(k) ?? open.rates.get(`*:${k.split(":")[1]}`) ?? 0;
  let noPurchaseKg = 0;
  const list = [...keys].map((k) => {
    const [b, f] = k.split(":").map(Number);
    const s = sales.find((x) => Number(x.branch_id) === b && Number(x.fish_id) === f);
    const p = pur.find((x) => Number(x.branch_id) === b && Number(x.fish_id) === f);
    const ov = open.per.get(k)?.value ?? 0, cv = close.per.get(k)?.value ?? 0;
    const trv = Number(s?.tr ?? 0) * rate(k);
    const pa = Number(p?.amt ?? 0);
    const cogs = ov + pa + trv - cv;
    const amt = Number(s?.amt ?? 0);
    noPurchaseKg += Math.max(0, Number(s?.added ?? 0) - Number(p?.kg ?? 0));
    return { b, branch: ctx.branches.get(b) ?? String(b), fish: fishName.get(f) ?? String(f), kg: Number(s?.kg ?? 0), waste: Number(s?.waste ?? 0), amt, pa, ov, trv, cv, cogs, gp: amt - cogs };
  }).filter((x) => x.amt > 0.004 || x.pa > 0.004 || x.ov > 0.004 || x.cv > 0.004).sort((x, y) => x.b - y.b || y.gp - x.gp);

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
  const t = totals(await loadEntries(BEGIN, asOn));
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
  row(`  मासळीचा स्टॉक (${stock.kg.toFixed(1)} kg, खरेदी भावाने)`, stock.value);
  const assetTotal = assets.reduce((a, x) => a + x.bal, 0) + stock.value;
  row("एकूण मालमत्ता", assetTotal, "grand");

  const diff = assetTotal - (capTotal + liabTotal);
  const warnings: string[] = [];
  if (Math.abs(diff) > 1) warnings.push(`ताळेबंद ${money(Math.abs(diff))} ने जुळत नाही — एखादी हाताने केलेली नोंद तपासा.`);
  if (assets.some((x) => x.m.section === "cash" && x.bal < -0.5) || assets.some((x) => x.m.section === "bank" && x.bal < -0.5)) warnings.push("रोख / बँक शिल्लक उणे (−) आहे — Tally मधील सुरुवातीची शिल्लक «नोंदी» मध्ये भरल्यावर हे बरोबर होईल.");
  if (stock.noCostKg > 0.5) warnings.push(`${stock.noCostKg.toFixed(1)} kg मासळीचा खरेदी भाव माहीत नाही (हा माल «खरेदी» मधून नोंदवलेला नाही), म्हणून तो ₹0 धरला आहे. माल आल्यावर «खरेदी» मधून नोंदवा म्हणजे स्टॉकची खरी किंमत दिसेल.`);
  if (!cap.length) warnings.push("भांडवल / सुरुवातीची शिल्लक अजून भरलेली नाही. Tally मधील शेवटच्या दिवसाची शिल्लक «नोंदी → सुरुवातीची शिल्लक» मध्ये भरा.");
  return {
    id: "book_balance", title: `${title} — ${asOn.split("-").reverse().join("/")} रोजी`, rows, warnings,
    columns: [{ key: "label", label: "तपशील", kind: "text" }, { key: "amount", label: "रक्कम (₹)", kind: "inr" }],
    summary: [{ label: "एकूण मालमत्ता", value: money(assetTotal) }, { label: "एकूण भांडवल व देणी", value: money(capTotal + liabTotal) }, { label: "जुळते?", value: Math.abs(diff) <= 1 ? "होय ✓" : "नाही" }],
  };
}
