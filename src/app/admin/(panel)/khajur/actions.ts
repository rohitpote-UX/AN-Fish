"use server";

import { getTr } from "@/lib/adminLang";
import { revalidatePath } from "next/cache";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSuper } from "@/lib/adminAuth";
import { checkFishImage } from "@/lib/fishImage";
import type { KhajurStatus } from "@/lib/khajurShared";

export type KState = { ok?: string; error?: string };
const done = () => { revalidatePath("/admin", "layout"); revalidatePath("/", "layout"); };

/* ------------------------------------------------------------------ products (head office only) */
const Product = z.object({
  nameMr: z.string().trim().min(2).max(160),
  nameEn: z.string().trim().min(2).max(160),
  origin: z.string().trim().max(80).optional(),
  description: z.string().trim().max(300).optional(),
  unit: z.string().trim().min(1).max(40),
  price: z.coerce.number().min(0).max(1_000_000),
  mrp: z.union([z.literal(""), z.coerce.number().min(0).max(1_000_000)]),
  stock: z.union([z.literal(""), z.coerce.number().int().min(0).max(1_000_000)]),
});

export async function saveKhajurProductAction(id: number | null, _p: KState, form: FormData): Promise<KState> {
  const tr = await getTr();
  await requireSuper();
  const p = Product.safeParse({
    nameMr: form.get("nameMr"), nameEn: form.get("nameEn"), origin: form.get("origin") || undefined, description: form.get("description") || undefined,
    unit: form.get("unit"), price: form.get("price") || 0, mrp: String(form.get("mrp") ?? ""), stock: String(form.get("stock") ?? ""),
  });
  if (!p.success) return { error: tr("नाव (मराठी व English), पॅक / वजन आणि भाव तपासा") };
  const d = p.data;
  const photo = form.get("image");
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto) { const e = checkFishImage(photo); if (e) return { error: e }; }
  let pid = id;
  const vals = [d.nameMr, d.nameEn, d.origin || null, d.description || null, d.unit, d.price, d.mrp === "" ? null : d.mrp, d.stock === "" ? null : d.stock];
  if (pid) {
    await db().query("UPDATE khajur_products SET name_mr=?, name_en=?, origin=?, description=?, unit_label=?, price=?, mrp=?, stock_qty=? WHERE id=?", [...vals, pid]);
  } else {
    const base = d.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "khajur";
    let slug = base;
    for (let i = 2; ; i++) { const [x] = await db().query<RowDataPacket[]>("SELECT id FROM khajur_products WHERE slug=?", [slug]); if (!x[0]) break; slug = `${base}-${i}`; }
    const [mx] = await db().query<RowDataPacket[]>("SELECT COALESCE(MAX(sort_order),0)+1 AS n FROM khajur_products");
    const [ins] = await db().query<ResultSetHeader>("INSERT INTO khajur_products (name_mr, name_en, origin, description, unit_label, price, mrp, stock_qty, slug, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?)", [...vals, slug, mx[0].n]);
    pid = ins.insertId;
  }
  if (hasPhoto) {
    const f = photo as File;
    await db().query("INSERT INTO khajur_images (product_id, mime, data) VALUES (?,?,?) ON DUPLICATE KEY UPDATE mime=VALUES(mime), data=VALUES(data)", [pid, f.type, Buffer.from(await f.arrayBuffer())]);
    await db().query("UPDATE khajur_products SET image_url=? WHERE id=?", [`/api/khajur-image/${pid}-${Date.now().toString(36)}`, pid]);
  }
  done();
  return { ok: id ? tr("सेव्ह झाले") : tr("नवीन खजूर जोडला — वेबसाइटवर लगेच दिसेल") };
}

export async function toggleKhajurProductAction(id: number) {
  await requireSuper();
  await db().query("UPDATE khajur_products SET is_active = 1 - is_active WHERE id=?", [id]);
  done();
}

const Settings = z.object({
  whatsapp: z.string().trim().regex(/^\+?[0-9 ]{10,16}$/),
  deliveryCharge: z.coerce.number().min(0).max(100000),
  freeAbove: z.union([z.literal(""), z.coerce.number().min(0).max(10_000_000)]),
  deliveryNote: z.string().trim().max(200).optional(),
});
export async function saveKhajurSettingsAction(_p: KState, form: FormData): Promise<KState> {
  const tr = await getTr();
  await requireSuper();
  const p = Settings.safeParse({ whatsapp: form.get("whatsapp"), deliveryCharge: form.get("deliveryCharge") || 0, freeAbove: String(form.get("freeAbove") ?? ""), deliveryNote: form.get("deliveryNote") || undefined });
  if (!p.success) return { error: tr("WhatsApp नंबर आणि डिलिव्हरी चार्ज तपासा") };
  let wa = p.data.whatsapp.replace(/\D/g, "");
  if (wa.length === 10) wa = `91${wa}`;
  await db().query("UPDATE khajur_settings SET whatsapp=?, delivery_charge=?, free_above=?, delivery_note=?, is_open=? WHERE id=1",
    [wa, p.data.deliveryCharge, p.data.freeAbove === "" ? null : p.data.freeAbove, p.data.deliveryNote || null, form.get("isOpen") === "on" ? 1 : 0]);
  done();
  return { ok: tr("सेटिंग्ज सेव्ह झाल्या") };
}

/* ------------------------------------------------------------------ orders */
const FLOW: Record<KhajurStatus, KhajurStatus[]> = {
  new: ["confirmed", "cancelled"], confirmed: ["out_for_delivery", "cancelled"], out_for_delivery: ["delivered", "cancelled"], delivered: [], cancelled: [],
};

export async function setKhajurStatusAction(id: number, to: KhajurStatus, reason?: string): Promise<{ ok: boolean; error?: string }> {
  const tr = await getTr();
  await requireSuper();
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query<RowDataPacket[]>("SELECT status FROM khajur_orders WHERE id=? FOR UPDATE", [id]);
    const from = r[0]?.status as KhajurStatus | undefined;
    if (!from || !FLOW[from].includes(to)) { await conn.rollback(); return { ok: false, error: tr("ही स्थिती आता बदलता येत नाही") }; }
    if (to === "cancelled") {
      // stock that was held for this order goes back
      const [items] = await conn.query<RowDataPacket[]>("SELECT product_id, qty FROM khajur_order_items WHERE order_id=?", [id]);
      for (const i of items) await conn.query("UPDATE khajur_products SET stock_qty = stock_qty + ? WHERE id=? AND stock_qty IS NOT NULL", [i.qty, i.product_id]);
      await conn.query("UPDATE khajur_orders SET status='cancelled', cancel_reason=? WHERE id=?", [(reason ?? "").slice(0, 200) || null, id]);
    } else {
      await conn.query(`UPDATE khajur_orders SET status=?${to === "delivered" ? ", delivered_at=NOW()" : ""} WHERE id=?`, [to, id]);
    }
    await conn.commit();
  } catch {
    await conn.rollback();
    return { ok: false, error: tr("बदल सेव्ह झाला नाही") };
  } finally {
    conn.release();
  }
  done();
  return { ok: true };
}

export async function markKhajurPaidAction(id: number, mode: "cod" | "upi" | "cash", amount: number): Promise<{ ok: boolean; error?: string }> {
  const tr = await getTr();
  await requireSuper();
  if (!["cod", "upi", "cash"].includes(mode) || !Number.isFinite(amount) || amount < 0) return { ok: false, error: tr("रक्कम तपासा") };
  const [r] = await db().query<RowDataPacket[]>("SELECT total, status FROM khajur_orders WHERE id=?", [id]);
  if (!r[0] || r[0].status === "cancelled") return { ok: false, error: tr("ऑर्डर सापडली नाही / रद्द आहे") };
  if (amount > Number(r[0].total) + 0.01) return { ok: false, error: tr("ऑर्डरच्या रकमेपेक्षा जास्त") };
  await db().query("UPDATE khajur_orders SET payment_mode=?, paid_amount=?, paid_at=IF(?>0, NOW(), NULL) WHERE id=?", [mode, amount, amount, id]);
  done();
  return { ok: true };
}
