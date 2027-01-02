import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { SFX_TEXT } from "@/lib/khajurShared";
import { sfxTest } from "@/lib/shadowfax";

/** Prepaid orders with no money after this many hours go to their own list. They are never cancelled and keep their stock. */
export const LATE_HOURS = 24;
const UNPAID = "(o.status='new' AND o.payment_mode<>'cod' AND o.paid_amount < o.total - 0.01)";
const LATE = `(${UNPAID} AND o.created_at < NOW() - INTERVAL ${LATE_HOURS} HOUR)`;

export type Bucket = "pay" | "late" | "send" | "way" | "problem" | "delivered" | "cancelled";
/** What has to be done with an order, as SQL. `cols` = the courier columns exist. */
export function bucketSql(cols: boolean) {
  const bad = Object.entries(SFX_TEXT).filter(([, v]) => v.bad).map(([k]) => `'${k}'`).join(",");
  return `CASE WHEN o.status='cancelled' THEN 'cancelled' WHEN o.status='delivered' THEN 'delivered'
    ${cols ? `WHEN o.status IN ('confirmed','out_for_delivery') AND o.sfx_status IN (${bad})${sfxTest() ? "" : " AND o.sfx_test=0"} THEN 'problem'` : ""}
    WHEN o.status='out_for_delivery' THEN 'way' WHEN ${LATE} THEN 'late' WHEN ${UNPAID} THEN 'pay' ELSE 'send' END`;
}

/** New khajur orders for the menu badge; the old unpaid ones would keep it lit for ever. */
export async function newKhajurCount(): Promise<number> {
  try {
    const [k] = await db().query<RowDataPacket[]>(`SELECT COUNT(*) n FROM khajur_orders o WHERE o.status='new' AND NOT ${LATE}`);
    return Number(k[0]?.n ?? 0);
  } catch { return 0; /* table may not exist yet */ }
}
