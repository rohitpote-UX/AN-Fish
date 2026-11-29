import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { todayIST } from "@/lib/adminAuth";
import type { StockRow } from "@/app/admin/(panel)/StockEditor";
import { SPECIES_LIST } from "@/data/species";

/** Today's rows for a branch; price defaults to the latest earlier price so admins don't retype it. */
export type StockSheet = { day: string; rows: StockRow[]; usesBills: boolean; prevDay: string | null; categories: { slug: string; name: string }[]; lowKg: number };

export async function loadStock(branchId: number): Promise<StockSheet> {
  const day = todayIST();
  const [r] = await db().query<RowDataPacket[]>(
    `SELECT f.id, f.slug, f.image_url, f.name_mr, f.name_en, f.category,
        t.price_per_kg AS t_price, t.opening_kg, t.added_kg, t.transfer_kg, t.closing_kg, t.sold_out,
        (SELECT COALESCE(SUM(w.qty_kg),0) FROM wastage w WHERE w.branch_id=? AND w.fish_id=f.id AND w.day=? AND w.is_deleted=0) AS wastage,
        (SELECT COALESCE(SUM(bi.qty_kg),0) FROM bill_items bi JOIN bills bl ON bl.id=bi.bill_id WHERE bl.branch_id=? AND bi.fish_id=f.id AND bl.bill_day=? AND bl.is_void=0) AS billed,
        (SELECT p.price_per_kg FROM stock_days p WHERE p.branch_id=? AND p.fish_id=f.id AND p.day<? ORDER BY p.day DESC LIMIT 1) AS prev_price
     FROM fish_items f
     LEFT JOIN stock_days t ON t.fish_id=f.id AND t.branch_id=? AND t.day=?
     WHERE f.is_active=1 ORDER BY f.sort_order, f.id`,
    [branchId, day, branchId, day, branchId, day, branchId, day],
  );
  const [bc] = await db().query<RowDataPacket[]>("SELECT COUNT(*) AS n FROM bills WHERE branch_id=? AND bill_day=? AND is_void=0", [branchId, day]);
  // What was left on the branch's previous stock day (closing count if entered, else the book figure)
  const [pd] = await db().query<RowDataPacket[]>("SELECT DATE_FORMAT(MAX(day),'%Y-%m-%d') AS d FROM stock_days WHERE branch_id=? AND day<?", [branchId, day]);
  const prevDay: string | null = pd[0]?.d ?? null;
  const prevLeft = new Map<number, number>();
  if (prevDay) {
    const [pr] = await db().query<RowDataPacket[]>(
      `SELECT s.fish_id, COALESCE(s.closing_kg, s.opening_kg+s.added_kg+s.transfer_kg
          -(SELECT COALESCE(SUM(w.qty_kg),0) FROM wastage w WHERE w.branch_id=s.branch_id AND w.fish_id=s.fish_id AND w.day=s.day AND w.is_deleted=0)
          -(SELECT COALESCE(SUM(bi.qty_kg),0) FROM bill_items bi JOIN bills bl ON bl.id=bi.bill_id WHERE bl.branch_id=s.branch_id AND bi.fish_id=s.fish_id AND bl.bill_day=s.day AND bl.is_void=0)) AS left_kg
       FROM stock_days s WHERE s.branch_id=? AND s.day=?`, [branchId, prevDay]);
    for (const x of pr) prevLeft.set(Number(x.fish_id), Math.max(0, Math.round(Number(x.left_kg) * 100) / 100));
  }
  const [cats] = await db().query<RowDataPacket[]>("SELECT slug, name_mr FROM categories ORDER BY id");
  const [ls] = await db().query<RowDataPacket[]>("SELECT low_stock_kg FROM branch_settings WHERE branch_id=?", [branchId]);
  return {
    day, prevDay,
    categories: cats.map((c) => ({ slug: String(c.slug), name: String(c.name_mr) })),
    lowKg: ls[0] ? Number(ls[0].low_stock_kg) : 3,
    usesBills: Number(bc[0].n) > 0,
    rows: r.map((x) => ({
      fishId: x.id,
      nameMr: x.name_mr,
      nameEn: x.name_en,
      price: Number(x.t_price ?? x.prev_price ?? 0),
      opening: Number(x.opening_kg ?? 0),
      added: Number(x.added_kg ?? 0),
      transfer: Number(x.transfer_kg ?? 0),
      closing: x.closing_kg === null || x.closing_kg === undefined ? null : Number(x.closing_kg),
      wastage: Number(x.wastage ?? 0),
      billed: Number(x.billed ?? 0),
      soldOut: !!x.sold_out,
      category: x.category ?? null,
      image: x.image_url || SPECIES_LIST.find((sp) => sp.slug === x.slug)?.image || null,
      prevLeft: prevLeft.has(Number(x.id)) ? prevLeft.get(Number(x.id))! : null,
    })),
  };
}
