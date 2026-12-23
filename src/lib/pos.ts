import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { todayIST } from "@/lib/adminAuth";
import { SPECIES_LIST } from "@/data/species";
import { BRANCHES_LIST } from "@/data/branches";

export type PosFish = {
  id: number; slug: string; nameMr: string; nameEn: string; image: string | null; category: string | null;
  price: number; left: number;
};

export type BillItem = { name: string; nameEn: string | null; qty: number; rate: number; amount: number; cut: string | null };
export type BillData = {
  id: number; branchId: number; billNo: number; day: string; time: string;
  branchName: string; branchAddress: string | null; branchPhone: string | null;
  branchNameEn: string | null; branchAddressEn: string | null; cashier: string | null;
  items: BillItem[]; subtotal: number; discount: number; total: number;
  mode: "cash" | "upi" | "other" | "split" | "unpaid"; cash: number; upi: number; other: number; paid: boolean; customerName: string | null; customerPhone: string | null;
  isVoid: boolean; voidReason: string | null;
};

const shortBranch = (n: string) => n.replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "");

/** English name / address of a branch from the website's branch list (null when the branch is not listed there). */
function branchEn(slug: string): { branchNameEn: string | null; branchAddressEn: string | null } {
  const x = BRANCHES_LIST.find((b) => b.slug === slug);
  return { branchNameEn: x ? x.nameEn.replace(/^AN Fish World\s*—\s*/, "") : null, branchAddressEn: x?.addressEn ?? null };
}

/** Clearly a sample: fixed made-up numbers, only used to preview / test-print how a bill will look. */
export function sampleBill(b: { id: number; slug?: string; name: string; address: string | null; whatsapp: string | null }, fish: { mr: string; en: string; rate: number }[] = []): BillData {
  const f1 = fish[0], f2 = fish[1];
  const r1 = f1?.rate || 100, r2 = f2?.rate || 200;
  const a1 = Math.round(1.25 * r1), a2 = Math.round(0.5 * r2);
  return {
    id: 0, branchId: b.id, billNo: 1, day: todayIST(), time: new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }),
    branchName: shortBranch(String(b.name)), branchAddress: b.address, branchPhone: b.whatsapp, ...branchEn(b.slug ?? ""), cashier: "Counter",
    items: [
      { name: f1?.mr ?? "नमुना मासा (टेस्ट)", nameEn: f1?.en ?? "Sample fish (test)", qty: 1.25, rate: r1, amount: a1, cut: "कालवण कट" },
      { name: f2?.mr ?? "नमुना मासा २ (टेस्ट)", nameEn: f2?.en ?? "Sample fish 2 (test)", qty: 0.5, rate: r2, amount: a2, cut: null },
    ],
    subtotal: a1 + a2, discount: 0, total: a1 + a2, mode: "split", cash: Math.round((a1 + a2) / 2), upi: a1 + a2 - Math.round((a1 + a2) / 2), other: 0, paid: true, customerName: null, customerPhone: null, isVoid: false, voidReason: null,
  };
}

/** Fish the branch has priced today, with live remaining kg (after wastage and counter bills). */
export async function loadPosFish(branchId: number): Promise<PosFish[]> {
  const day = todayIST();
  const [r] = await db().query<RowDataPacket[]>(
    `SELECT f.id, f.slug, f.name_mr, f.name_en, f.category, f.image_url, s.price_per_kg, s.opening_kg, s.added_kg+s.transfer_kg AS added_kg, s.closing_kg, s.sold_out,
        (SELECT COALESCE(SUM(w.qty_kg),0) FROM wastage w WHERE w.branch_id=s.branch_id AND w.fish_id=s.fish_id AND w.day=s.day AND w.is_deleted=0) AS wastage,
        (SELECT COALESCE(SUM(bi.qty_kg),0) FROM bill_items bi JOIN bills bl ON bl.id=bi.bill_id
           WHERE bl.branch_id=s.branch_id AND bi.fish_id=s.fish_id AND bl.bill_day=s.day AND bl.is_void=0) AS billed
     FROM stock_days s JOIN fish_items f ON f.id=s.fish_id
     WHERE s.branch_id=? AND s.day=? AND s.price_per_kg>0 AND f.is_active=1 ORDER BY f.sort_order, f.id`,
    [branchId, day],
  );
  return r.map((x) => ({
    id: x.id, slug: x.slug, nameMr: x.name_mr, nameEn: x.name_en, category: x.category,
    image: x.image_url || SPECIES_LIST.find((sp) => sp.slug === x.slug)?.image || null,
    price: Number(x.price_per_kg),
    // After the day is closed (closing entered) nothing more can be sold.
    left: x.sold_out || x.closing_kg !== null ? 0 : Math.max(0, Number(x.opening_kg) + Number(x.added_kg) - Number(x.wastage) - Number(x.billed)),
  }));
}

/** Bills of one branch for a day (newest first), with their items. */
/** The page lists at most this many bills; its totals (loadBillTotals) always count every bill. */
export const BILLS_SHOWN = 500;

export async function loadBillTotals(branchId: number | null, day: string) {
  const [r] = await db().query<RowDataPacket[]>(
    `SELECT COUNT(*) AS c, COALESCE(SUM(is_void),0) AS voids, COALESCE(SUM(IF(is_void, 0, total)),0) AS total, COALESCE(SUM(IF(is_void, 0, cash_amount)),0) AS cash,
            COALESCE(SUM(IF(is_void, 0, upi_amount + other_amount)),0) AS upi, COALESCE(SUM(IF(is_void=0 AND paid_at IS NULL, total, 0)),0) AS due, COALESCE(SUM(is_void=0 AND paid_at IS NULL),0) AS due_n
     FROM bills WHERE bill_day=?${branchId ? " AND branch_id=?" : ""}`, branchId ? [day, branchId] : [day]);
  const n = (k: string) => Number(r[0][k]);
  return { all: n("c"), voids: n("voids"), total: n("total"), cash: n("cash"), upi: n("upi"), due: n("due"), dueCount: n("due_n") };
}

export async function loadBills(branchId: number | null, day: string): Promise<BillData[]> {
  const [bills] = await db().query<RowDataPacket[]>(
    `SELECT bl.*, b.name AS branch_name, b.slug AS branch_slug, b.address AS branch_address, b.whatsapp AS branch_phone, u.name AS cashier
     FROM bills bl JOIN branches b ON b.id=bl.branch_id LEFT JOIN users u ON u.id=bl.created_by WHERE bl.bill_day=?${branchId ? " AND bl.branch_id=?" : ""} ORDER BY bl.id DESC LIMIT ${BILLS_SHOWN}`,
    branchId ? [day, branchId] : [day],
  );
  if (!bills.length) return [];
  const [items] = await db().query<RowDataPacket[]>(
    `SELECT bi.bill_id, bi.fish_name, f.name_en, bi.qty_kg, bi.price_per_kg, bi.amount, bi.cut FROM bill_items bi LEFT JOIN fish_items f ON f.id=bi.fish_id WHERE bi.bill_id IN (?) ORDER BY bi.id`,
    [bills.map((b) => b.id)],
  );
  return bills.map((b) => ({
    id: Number(b.id), branchId: Number(b.branch_id), billNo: b.bill_no, day: String(b.bill_day instanceof Date ? b.bill_day.toISOString().slice(0, 10) : b.bill_day).slice(0, 10),
    time: new Date(b.created_at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }),
    branchName: shortBranch(String(b.branch_name)), branchAddress: b.branch_address, branchPhone: b.branch_phone,
    ...branchEn(String(b.branch_slug)), cashier: b.cashier ?? null,
    items: items.filter((i) => Number(i.bill_id) === Number(b.id)).map((i) => ({ name: i.fish_name, nameEn: i.name_en ?? null, qty: Number(i.qty_kg), rate: Number(i.price_per_kg), amount: Number(i.amount), cut: i.cut })),
    subtotal: Number(b.subtotal), discount: Number(b.discount), total: Number(b.total), mode: b.payment_mode,
    cash: Number(b.cash_amount), upi: Number(b.upi_amount), other: Number(b.other_amount), paid: b.paid_at !== null,
    customerName: b.customer_name, customerPhone: b.customer_phone, isVoid: !!b.is_void, voidReason: b.void_reason,
  }));
}
