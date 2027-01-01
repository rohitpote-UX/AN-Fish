"use server";

import { getTr } from "@/lib/adminLang";
import { revalidatePath } from "next/cache";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { db } from "@/lib/db";
import { canAccessBranch, requireSession, todayIST } from "@/lib/adminAuth";

export type TransferResult = { ok: true; id: number } | { ok: false; error: string };

const Payload = z.object({
  fromBranchId: z.number().int().positive().optional(),
  toBranchId: z.number().int().positive(),
  lines: z.array(z.object({ fishId: z.number().int().positive(), qty: z.number().gt(0).max(100000) })).min(1).max(40),
  note: z.string().trim().max(200).optional(),
});

const short = (n: string) => String(n).replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "");

/** Lock today's stock row of one fish in one branch and return what is left (null = no row). */
async function lockRow(conn: PoolConnection, branchId: number, fishId: number, day: string) {
  const [r] = await conn.query<RowDataPacket[]>(
    `SELECT s.price_per_kg, s.opening_kg, s.added_kg, s.transfer_kg, s.closing_kg, f.name_mr,
        (SELECT COALESCE(SUM(w.qty_kg),0) FROM wastage w WHERE w.branch_id=s.branch_id AND w.fish_id=s.fish_id AND w.day=s.day AND w.is_deleted=0) AS wastage,
        (SELECT COALESCE(SUM(bi.qty_kg),0) FROM bill_items bi JOIN bills bl ON bl.id=bi.bill_id WHERE bl.branch_id=s.branch_id AND bi.fish_id=s.fish_id AND bl.bill_day=s.day AND bl.is_void=0) AS billed
     FROM stock_days s JOIN fish_items f ON f.id=s.fish_id WHERE s.branch_id=? AND s.fish_id=? AND s.day=? FOR UPDATE`,
    [branchId, fishId, day],
  );
  const x = r[0];
  if (!x) return null;
  return {
    name: String(x.name_mr),
    closed: x.closing_kg !== null,
    transfer: Number(x.transfer_kg),
    left: Number(x.opening_kg) + Number(x.added_kg) + Number(x.transfer_kg) - Number(x.wastage) - Number(x.billed),
  };
}

/** Add kg to a branch's stock for today (creating the row with the last known price if needed). */
async function addToBranch(conn: PoolConnection, branchId: number, fishId: number, day: string, qty: number, reason: string, uid: number, fallbackPrice: number) {
  const tr = await getTr();
  const row = await lockRow(conn, branchId, fishId, day);
  if (row?.closed) return tr("{0}: आजचे क्लोजिंग आधीच भरले आहे. आधी स्टॉक स्क्रीनवर क्लोजिंग रिकामे करा.", row.name);
  if (row) {
    await conn.query("UPDATE stock_days SET transfer_kg=transfer_kg+?, updated_by=? WHERE branch_id=? AND fish_id=? AND day=?", [qty, uid, branchId, fishId, day]);
  } else {
    const [pp] = await conn.query<RowDataPacket[]>("SELECT price_per_kg FROM stock_days WHERE branch_id=? AND fish_id=? AND day<? AND price_per_kg>0 ORDER BY day DESC LIMIT 1", [branchId, fishId, day]);
    await conn.query("INSERT INTO stock_days (branch_id, fish_id, day, price_per_kg, transfer_kg, updated_by) VALUES (?,?,?,?,?,?)", [branchId, fishId, day, pp[0] ? Number(pp[0].price_per_kg) : fallbackPrice, qty, uid]);
  }
  const before = row?.left ?? 0;
  await conn.query("INSERT INTO stock_movements (branch_id, fish_id, day, kind, prev_value, new_value, reason, created_by) VALUES (?,?,?,'transfer_in',?,?,?,?)", [branchId, fishId, day, before, before + qty, reason, uid]);
  return null;
}

/**
 * Send fish from one branch to another. The kg leave the sender's stock now (in transit),
 * and are added to the receiver's stock only when the receiver confirms — so nothing is counted twice,
 * and transferred fish is never counted as a sale or a purchase.
 */
export async function createTransferAction(input: z.input<typeof Payload>): Promise<TransferResult> {
  const tr = await getTr();
  const s = await requireSession();
  const p = Payload.safeParse(input);
  if (!p.success) return { ok: false, error: tr("मासा आणि प्रमाण (kg) तपासा") };
  const d = p.data;
  const isHead = s.role === "abnexa" || s.role === "super_admin";
  const from = isHead ? d.fromBranchId ?? 0 : s.branchId ?? 0;
  if (!from || !canAccessBranch(s, from)) return { ok: false, error: tr("पाठवणारी शाखा निवडा") };
  if (d.toBranchId === from) return { ok: false, error: tr("त्याच शाखेला माल पाठवता येत नाही") };

  const day = todayIST();
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const [tb] = await conn.query<RowDataPacket[]>("SELECT id, name FROM branches WHERE id=? AND is_active=1", [d.toBranchId]);
    if (!tb[0]) { await conn.rollback(); return { ok: false, error: tr("मिळणारी शाखा सापडली नाही") }; }
    const want = new Map<number, number>();
    for (const l of d.lines) want.set(l.fishId, Math.round(((want.get(l.fishId) ?? 0) + l.qty) * 100) / 100);

    const [ins] = await conn.query<ResultSetHeader>("INSERT INTO stock_transfers (from_branch_id, to_branch_id, sent_day, note, created_by) VALUES (?,?,?,?,?)", [from, d.toBranchId, day, d.note || null, s.uid]);
    for (const [fishId, qty] of want) {
      const row = await lockRow(conn, from, fishId, day);
      if (!row) { await conn.rollback(); return { ok: false, error: tr("या माशाचा आजचा स्टॉक या शाखेत नाही") }; }
      if (row.closed) { await conn.rollback(); return { ok: false, error: tr("{0}: आजचे क्लोजिंग आधीच भरले आहे", row.name) }; }
      if (qty > row.left + 1e-9) { await conn.rollback(); return { ok: false, error: tr("{0}: फक्त {1} kg शिल्लक आहे", row.name, Math.max(0, row.left).toFixed(2)) }; }
      await conn.query("INSERT INTO stock_transfer_items (transfer_id, fish_id, qty_kg) VALUES (?,?,?)", [ins.insertId, fishId, qty]);
      await conn.query("UPDATE stock_days SET transfer_kg=transfer_kg-?, updated_by=? WHERE branch_id=? AND fish_id=? AND day=?", [qty, s.uid, from, fishId, day]);
      await conn.query("INSERT INTO stock_movements (branch_id, fish_id, day, kind, prev_value, new_value, reason, created_by) VALUES (?,?,?,'transfer_out',?,?,?,?)",
        [from, fishId, day, row.left, row.left - qty, `हस्तांतरण #${ins.insertId} → ${short(tb[0].name)}`, s.uid]);
    }
    await conn.commit();
    revalidatePath("/admin", "layout");
    return { ok: true, id: ins.insertId };
  } catch {
    await conn.rollback();
    return { ok: false, error: tr("माल पाठवता आला नाही, पुन्हा प्रयत्न करा") };
  } finally {
    conn.release();
  }
}

async function loadTransfer(conn: PoolConnection, id: number) {
  const [t] = await conn.query<RowDataPacket[]>(
    `SELECT t.*, fb.name AS from_name, tb.name AS to_name FROM stock_transfers t
     JOIN branches fb ON fb.id=t.from_branch_id JOIN branches tb ON tb.id=t.to_branch_id WHERE t.id=? FOR UPDATE`, [id]);
  if (!t[0]) return null;
  const [items] = await conn.query<RowDataPacket[]>(
    `SELECT ti.fish_id, ti.qty_kg, (SELECT sd.price_per_kg FROM stock_days sd WHERE sd.branch_id=? AND sd.fish_id=ti.fish_id AND sd.day=?) AS price
     FROM stock_transfer_items ti WHERE ti.transfer_id=?`, [t[0].from_branch_id, String(t[0].sent_day).slice(0, 10), id]);
  return { t: t[0], items };
}

/** Receiving branch confirms the fish arrived: it is added to that branch's stock for today. */
export async function receiveTransferAction(id: number): Promise<{ ok: boolean; error?: string }> {
  const tr = await getTr();
  const s = await requireSession();
  const day = todayIST();
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const x = await loadTransfer(conn, id);
    if (!x || !canAccessBranch(s, x.t.to_branch_id)) { await conn.rollback(); return { ok: false, error: tr("हस्तांतरण सापडले नाही") }; }
    if (x.t.status !== "in_transit") { await conn.rollback(); return { ok: false, error: tr("हे हस्तांतरण आधीच पूर्ण / रद्द झाले आहे") }; }
    for (const it of x.items) {
      const err = await addToBranch(conn, x.t.to_branch_id, it.fish_id, day, Number(it.qty_kg), `हस्तांतरण #${id} ← ${short(x.t.from_name)}`, s.uid, Number(it.price ?? 0));
      if (err) { await conn.rollback(); return { ok: false, error: err }; }
    }
    await conn.query("UPDATE stock_transfers SET status='received', received_day=?, received_by=?, received_at=NOW() WHERE id=?", [day, s.uid, id]);
    await conn.commit();
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch {
    await conn.rollback();
    return { ok: false, error: tr("माल मिळाल्याची नोंद होऊ शकली नाही") };
  } finally {
    conn.release();
  }
}

/** Cancel a transfer still on the way: the kg go back into the sending branch's stock for today. */
export async function cancelTransferAction(id: number): Promise<{ ok: boolean; error?: string }> {
  const tr = await getTr();
  const s = await requireSession();
  const day = todayIST();
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const x = await loadTransfer(conn, id);
    if (!x || !canAccessBranch(s, x.t.from_branch_id)) { await conn.rollback(); return { ok: false, error: tr("हस्तांतरण सापडले नाही") }; }
    if (x.t.status !== "in_transit") { await conn.rollback(); return { ok: false, error: tr("मिळालेले / रद्द झालेले हस्तांतरण रद्द करता येत नाही") }; }
    for (const it of x.items) {
      const err = await addToBranch(conn, x.t.from_branch_id, it.fish_id, day, Number(it.qty_kg), `हस्तांतरण #${id} रद्द (माल परत)`, s.uid, Number(it.price ?? 0));
      if (err) { await conn.rollback(); return { ok: false, error: err }; }
    }
    await conn.query("UPDATE stock_transfers SET status='cancelled' WHERE id=?", [id]);
    await conn.commit();
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch {
    await conn.rollback();
    return { ok: false, error: tr("रद्द करता आले नाही") };
  } finally {
    conn.release();
  }
}
