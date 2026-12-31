import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

/** Tiny key/value store for website switches controlled by head office. Creates its table on first use. */
let ready: Promise<void> | null = null;
function ensure() {
  if (!ready) {
    ready = db().query(
      "CREATE TABLE IF NOT EXISTS site_settings (k VARCHAR(64) PRIMARY KEY, v VARCHAR(255) NOT NULL, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)",
    ).then(() => undefined).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

export async function getSiteSetting(k: string, fallback: string): Promise<string> {
  try {
    await ensure();
    const [r] = await db().query<RowDataPacket[]>("SELECT v FROM site_settings WHERE k=?", [k]);
    return r[0] ? String(r[0].v) : fallback;
  } catch {
    return fallback;
  }
}

export async function setSiteSetting(k: string, v: string) {
  await ensure();
  await db().query("INSERT INTO site_settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v=VALUES(v)", [k, v]);
}

/** Head office switch: show today's fish prices on the public website (default: shown). */
export const showFishPrices = async () => (await getSiteSetting("show_fish_prices", "1")) === "1";

/** Abnexa switch: show the fish «ऑर्डर्स» section in the admin (default: hidden until online fish ordering starts). */
export const showFishOrders = async () => (await getSiteSetting("show_fish_orders", "0")) === "1";
