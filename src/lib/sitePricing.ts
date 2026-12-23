import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { todayIST } from "@/lib/adminAuth";
import { showFishPrices } from "@/lib/siteSettings";
import type { SitePricing } from "@/lib/sitePricingShared";

/**
 * Today's live prices for the public website, straight from the admin's stock sheets.
 * Price = the main branch (lowest id) if it priced the fish today, else the next branch (by id) that did.
 * Available = at least one branch still has stock left today.
 */
export async function getSitePricing(): Promise<SitePricing> {
  try {
    const show = await showFishPrices();
    const [r] = await db().query<RowDataPacket[]>(
      `SELECT f.slug, s.branch_id, s.price_per_kg, s.sold_out, s.closing_kg, s.opening_kg, s.added_kg+s.transfer_kg AS added_kg, s.updated_at,
              (SELECT COALESCE(SUM(w.qty_kg),0) FROM wastage w WHERE w.branch_id=s.branch_id AND w.fish_id=s.fish_id AND w.day=s.day AND w.is_deleted=0) AS wastage,
              (SELECT COALESCE(SUM(bi.qty_kg),0) FROM bill_items bi JOIN bills bl ON bl.id=bi.bill_id WHERE bl.branch_id=s.branch_id AND bi.fish_id=s.fish_id AND bl.bill_day=s.day AND bl.is_void=0) AS billed
         FROM stock_days s JOIN fish_items f ON f.id=s.fish_id JOIN branches b ON b.id=s.branch_id
        WHERE s.day=? AND s.price_per_kg>0 AND f.is_active=1 AND b.is_active=1
        ORDER BY s.branch_id`,
      [todayIST()],
    );
    const bySlug: SitePricing["bySlug"] = {};
    let latest = 0;
    for (const x of r) {
      const left = x.closing_kg === null ? Number(x.opening_kg) + Number(x.added_kg) - Number(x.wastage) - Number(x.billed) : Number(x.closing_kg);
      const avail = !x.sold_out && left > 0;
      const price = Number(x.price_per_kg);
      const cur = bySlug[x.slug];
      // rows come ordered by branch id, so the first one seen is the main branch's price
      if (!cur) bySlug[x.slug] = { price, available: avail };
      else cur.available = cur.available || avail;
      const t = new Date(x.updated_at).getTime();
      if (t > latest) latest = t;
    }
    return {
      show,
      updatedAt: latest ? new Date(latest).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }) : null,
      bySlug,
    };
  } catch {
    return { show: false, updatedAt: null, bySlug: {} };
  }
}
