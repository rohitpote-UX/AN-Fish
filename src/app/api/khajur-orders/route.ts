import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { deliveryFor, getKhajurSettings } from "@/lib/khajur";
import { ensureKhajurColumns } from "@/lib/khajurColumns";
import { PINCODE } from "@/lib/khajurShared";
import { deliversTo } from "@/lib/shadowfax";
import { trackPath } from "@/lib/trackKey";

const schema = z.object({
  pincode: z.string().regex(PINCODE),
  city: z.string().trim().min(2).max(50),
  items: z.array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(50) })).min(1).max(30),
  name: z.string().trim().min(2).max(120),
  phone: z.string().regex(/^[0-9]{10}$/),
  address: z.string().trim().min(8).max(380),
  area: z.string().trim().max(120).optional(),
  note: z.string().trim().max(300).optional(),
  website: z.string().max(0).optional(), // honeypot
});

const hits = new Map<string, { n: number; t: number }>();

/** Online khajur order with home delivery, paid first (no cash on delivery). Prices and stock always come from the database. */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const h = hits.get(ip);
  if (h && now - h.t < 60_000) { if (h.n >= 5) return NextResponse.json({ error: "Too many requests" }, { status: 429 }); h.n++; } else hits.set(ip, { n: 1, t: now });

  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid details" }, { status: 400 });
  const d = p.data;
  const settings = await getKhajurSettings();
  if (!settings.isOpen) return NextResponse.json({ error: "closed" }, { status: 409 });

  // paid first, so never take an order the courier cannot deliver (null = could not ask: accept, the shop decides)
  if ((await deliversTo(d.pincode)) === false) return NextResponse.json({ error: "pincode" }, { status: 409 });
  const hasPin = await ensureKhajurColumns(); // before the transaction: ALTER would commit it

  const want = new Map<number, number>();
  for (const i of d.items) want.set(i.id, (want.get(i.id) ?? 0) + i.qty);
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query<RowDataPacket[]>("SELECT id, name_mr, unit_label, price, stock_qty FROM khajur_products WHERE is_active=1 AND id IN (?) FOR UPDATE", [[...want.keys()]]);
    const byId = new Map(rows.map((r) => [Number(r.id), r]));
    const lines: { id: number; name: string; unit: string; qty: number; price: number; amount: number }[] = [];
    for (const [id, qty] of want) {
      const r = byId.get(id);
      if (!r || Number(r.price) <= 0) { await conn.rollback(); return NextResponse.json({ error: "unavailable", id }, { status: 409 }); }
      if (r.stock_qty !== null && Number(r.stock_qty) < qty) { await conn.rollback(); return NextResponse.json({ error: "stock", id, left: Number(r.stock_qty) }, { status: 409 }); }
      lines.push({ id, name: String(r.name_mr), unit: String(r.unit_label), qty, price: Number(r.price), amount: Number(r.price) * qty });
    }
    const subtotal = lines.reduce((a, l) => a + l.amount, 0);
    const delivery = deliveryFor(subtotal, settings);
    const [o] = await conn.query<ResultSetHeader>(
      `INSERT INTO khajur_orders (customer_name, customer_phone, address, area, note, subtotal, delivery_charge, total, payment_mode${hasPin ? ", pincode, city" : ""}) VALUES (?,?,?,?,?,?,?,?,'upi'${hasPin ? ",?,?" : ""})`,
      // without the column the pincode is kept inside the address, so it is never lost
      [d.name, d.phone, hasPin ? d.address : `${d.pincode} ${d.city}, ${d.address}`.slice(0, 400), d.area || null, d.note || null, subtotal, delivery, subtotal + delivery, ...(hasPin ? [d.pincode, d.city] : [])]);
    for (const l of lines) {
      await conn.query("INSERT INTO khajur_order_items (order_id, product_id, name, unit_label, qty, price, amount) VALUES (?,?,?,?,?,?,?)", [o.insertId, l.id, l.name, l.unit, l.qty, l.price, l.amount]);
      await conn.query("UPDATE khajur_products SET stock_qty = stock_qty - ? WHERE id=? AND stock_qty IS NOT NULL", [l.qty, l.id]);
    }
    await conn.commit();
    return NextResponse.json({ id: o.insertId, subtotal, delivery, total: subtotal + delivery, lines, whatsapp: settings.whatsapp, upiId: settings.upiId, upiName: settings.upiName, track: trackPath(o.insertId, d.phone) });
  } catch {
    await conn.rollback();
    return NextResponse.json({ error: "Could not save" }, { status: 500 });
  } finally {
    conn.release();
  }
}
