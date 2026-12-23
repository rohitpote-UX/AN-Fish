import "server-only";
import type { PoolConnection } from "mysql2/promise";

/**
 * Billing, wastage, transfers and stock edits of one branch take turns: each reads what is left only after the one
 * before it is saved, so together they can never use more than there is. Must be the FIRST query of the transaction.
 */
export async function lockBranch(conn: PoolConnection, branchId: number) {
  await conn.query("SELECT id FROM branches WHERE id=? FOR UPDATE", [branchId]);
}
