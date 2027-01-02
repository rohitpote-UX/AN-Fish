import { NextRequest, NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { z } from "zod";
import { db } from "@/lib/db";
import { syncOrder } from "@/lib/khajurCourier";
import { trackView } from "@/lib/khajurShared";
import { sfxOn, sfxTest } from "@/lib/shadowfax";
import { trackKeyOk } from "@/lib/trackKey";

const Id = z.number().int().positive().max(2_000_000_000);
const schema = z.union([z.object({ id: Id, phone: z.string().regex(/^[0-9]{10}$/) }), z.object({ id: Id, key: z.string().min(10).max(60) })]);

const hits = new Map<string, { n: number; t: number }>();
const tooMany = (k: string, max: number, ms: number) => {
  const now = Date.now(), h = hits.get(k);
  if (h && now - h.t < ms) return ++h.n > max;
  if (hits.size > 5000) hits.clear();
  hits.set(k, { n: 1, t: now });
  return false;
};

/** The order, when the mobile number or the secret of our WhatsApp link fits. */
const load = async (id: number, who: { phone: string } | { key: string }): Promise<RowDataPacket | undefined> => {
  const o = (await db().query<RowDataPacket[]>("SELECT *, DATE_FORMAT(CONVERT_TZ(created_at, @@session.time_zone, '+05:30'), '%d/%m/%Y') AS day FROM khajur_orders WHERE id=?", [id]))[0][0];
  if (!o) return undefined;
  return ("phone" in who ? o.customer_phone === who.phone : trackKeyOk(id, String(o.customer_phone), who.key)) ? o : undefined;
};

/** Where is my order? No login: order number + mobile, or the secret link. Name, address and phone are never sent back. */
export async function POST(req: NextRequest) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { id } = p.data;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  // the second limit stops someone trying many mobile numbers against one order
  if (tooMany(`ip:${ip}`, 15, 60_000) || tooMany(`o:${id}`, 30, 600_000)) return NextResponse.json({ error: "busy" }, { status: 429 });
  try {
    const first = await load(id, p.data);
    if (!first) return NextResponse.json({ error: "notfound" }, { status: 404 });
    let o: RowDataPacket = first;
    const hasParcel = () => !!o.sfx_awb && !(Number(o.sfx_test) === 1 && !sfxTest());
    if (hasParcel() && sfxOn() && ["confirmed", "out_for_delivery"].includes(o.status) && Date.now() - new Date(o.sfx_at ?? 0).getTime() > 5 * 60_000) {
      // newest status from the courier, but never keep the customer waiting for it
      await Promise.race([syncOrder(id).catch(() => null), new Promise((r) => setTimeout(r, 4000))]);
      o = (await load(id, p.data)) ?? o;
    }
    const [items] = await db().query<RowDataPacket[]>("SELECT name, unit_label, qty FROM khajur_order_items WHERE order_id=? ORDER BY id", [id]);
    const parcel = hasParcel();
    return NextResponse.json({
      id, day: o.day, total: Number(o.total),
      ...trackView({ status: o.status, payMode: o.payment_mode, total: Number(o.total), paid: Number(o.paid_amount), courier: parcel, sfxStatus: parcel ? o.sfx_status : null }),
      awb: parcel ? String(o.sfx_awb) : null, url: parcel ? o.sfx_track_url ?? null : null,
      items: items.map((i) => ({ name: String(i.name), unit: String(i.unit_label), qty: Number(i.qty) })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
