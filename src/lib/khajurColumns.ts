import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

/** Columns added after the first install: delivery pincode / city, courier booking, packed weight. */
const WANT: [table: string, column: string, type: string][] = [
  ["khajur_orders", "pincode", "CHAR(6) NULL"],
  ["khajur_orders", "city", "VARCHAR(50) NULL"],
  ["khajur_orders", "sfx_ref", "VARCHAR(60) NULL"],
  ["khajur_orders", "sfx_awb", "VARCHAR(30) NULL"],
  ["khajur_orders", "sfx_status", "VARCHAR(60) NULL"],
  ["khajur_orders", "sfx_text", "VARCHAR(160) NULL"],
  ["khajur_orders", "sfx_at", "DATETIME NULL"],
  ["khajur_orders", "sfx_track_url", "VARCHAR(300) NULL"],
  ["khajur_orders", "sfx_test", "TINYINT(1) NOT NULL DEFAULT 0"],
  ["khajur_products", "pack_weight_g", "INT NULL"],
];

let has = false;
/** Adds what is missing, once. false = the database did not allow it. Never call it inside a transaction (ALTER commits). */
export async function ensureKhajurColumns(): Promise<boolean> {
  if (has) return true;
  const missing = async () => {
    const [c] = await db().query<RowDataPacket[]>(
      "SELECT TABLE_NAME AS t, COLUMN_NAME AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('khajur_orders','khajur_products')",
    );
    const got = new Set(c.map((x) => `${x.t}.${x.c}`));
    return WANT.filter(([t, col]) => !got.has(`${t}.${col}`));
  };
  try {
    // two requests at the same moment may both try: the second look decides
    for (const [t, col, type] of await missing()) await db().query(`ALTER TABLE ${t} ADD COLUMN ${col} ${type}`).catch(() => undefined);
    has = (await missing()).length === 0;
  } catch { has = false; }
  return has;
}
