"use server";

import { getTr } from "@/lib/adminLang";
import { revalidatePath } from "next/cache";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { canAccessBranch, requireAbnexa, requireSession } from "@/lib/adminAuth";
import { setSiteSetting } from "@/lib/siteSettings";

const STATUSES = ["new", "confirmed", "ready", "completed", "cancelled"] as const;
export type OrderStatus = (typeof STATUSES)[number];

export async function setOrderStatusAction(orderId: number, status: OrderStatus) {
  const s = await requireSession();
  if (!STATUSES.includes(status)) return;
  const [r] = await db().query<RowDataPacket[]>("SELECT branch_id FROM orders WHERE id=?", [orderId]);
  if (!r[0] || !canAccessBranch(s, r[0].branch_id)) return; // branch admins can't touch other branches
  const [cur] = await db().query<RowDataPacket[]>("SELECT status FROM orders WHERE id=?", [orderId]);
  if (cur[0]?.status === status) return; // no duplicate history entry
  await db().query("UPDATE orders SET status=?, handled_by=? WHERE id=?", [status, s.uid, orderId]);
  await db().query("INSERT INTO order_events (order_id, status, by_user) VALUES (?,?,?)", [orderId, status, s.uid]);
  revalidatePath("/admin", "layout");
}

/** Abnexa switch: show / hide the fish orders section for every admin login. Khajur orders are not affected. */
export async function setOrdersSectionAction(show: boolean): Promise<{ ok: string }> {
  const tr = await getTr();
  await requireAbnexa();
  await setSiteSetting("show_fish_orders", show === true ? "1" : "0");
  revalidatePath("/admin", "layout");
  return { ok: show ? tr("ऑर्डर्स विभाग सुरू केला") : tr("ऑर्डर्स विभाग लपवला") };
}
