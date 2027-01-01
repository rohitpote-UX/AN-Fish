import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

/** The first databases allow 40 characters for timings, too short for two shifts. Widens the column once, when needed. */
export async function widenOpenTime(value?: string) {
  if (!value || value.length <= 40) return;
  const [c] = await db().query<RowDataPacket[]>(
    "SELECT CHARACTER_MAXIMUM_LENGTH AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='branches' AND COLUMN_NAME='open_time'",
  );
  if (Number(c[0]?.n) < 120) await db().query("ALTER TABLE branches MODIFY open_time VARCHAR(120) NULL");
}
