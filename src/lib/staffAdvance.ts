import "server-only";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";

/**
 * उचल still to be recovered from a staff member (given − deducted from salary). Locks the staff row, so two
 * entries saved at the same moment can't both use the same balance. Call inside a transaction.
 */
export async function lockedAdvance(conn: PoolConnection, staffId: number): Promise<number> {
  await conn.query("SELECT id FROM staff WHERE id=? FOR UPDATE", [staffId]);
  const [r] = await conn.query<RowDataPacket[]>(
    "SELECT COALESCE(SUM(CASE WHEN kind='advance' THEN amount END),0) AS adv, COALESCE(SUM(advance_recovered),0) AS rec FROM staff_payments WHERE staff_id=? AND is_deleted=0", [staffId]);
  return Number(r[0].adv) - Number(r[0].rec);
}

/**
 * Cancel one staff payment and its linked expense. Refused (returns the reason) when it is an advance that was
 * already deducted from a salary: that salary has to be cancelled first, or the balance would go below zero.
 */
export async function cancelStaffPayment(conn: PoolConnection, paymentId: number): Promise<string | null> {
  const [r] = await conn.query<RowDataPacket[]>("SELECT sp.staff_id, sp.expense_id FROM staff_payments sp JOIN staff s ON s.id=sp.staff_id WHERE sp.id=? AND sp.is_deleted=0 FOR UPDATE", [paymentId]);
  if (!r[0]) return null;
  await conn.query("UPDATE staff_payments SET is_deleted=1 WHERE id=?", [paymentId]);
  if ((await lockedAdvance(conn, Number(r[0].staff_id))) < -0.005) return "ही उचल पगारातून आधीच कापली आहे. आधी तो पगार रद्द करा, मग उचल रद्द करा.";
  if (r[0].expense_id) await conn.query("UPDATE expenses SET is_deleted=1 WHERE id=?", [r[0].expense_id]);
  return null;
}
