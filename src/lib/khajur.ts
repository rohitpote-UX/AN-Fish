import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { getSiteSetting } from "@/lib/siteSettings";

export type KhajurProduct = {
  id: number; slug: string; nameMr: string; nameEn: string; origin: string | null; description: string | null;
  unit: string; price: number; mrp: number | null; stock: number | null; image: string | null; active: boolean; /** packed weight in grams, for the courier */ weightG: number | null;
};
export type KhajurSettings = { whatsapp: string; deliveryCharge: number; freeAbove: number | null; deliveryNote: string; isOpen: boolean; /** where customers pay first; empty until head office fills it */ upiId: string; upiName: string };

export async function loadKhajurProducts(activeOnly: boolean): Promise<KhajurProduct[]> {
  const [r] = await db().query<RowDataPacket[]>(`SELECT * FROM khajur_products ${activeOnly ? "WHERE is_active=1" : ""} ORDER BY is_active DESC, sort_order, id`);
  return r.map((x) => ({
    id: Number(x.id), slug: String(x.slug), nameMr: String(x.name_mr), nameEn: String(x.name_en), origin: x.origin ?? null, description: x.description ?? null,
    unit: String(x.unit_label), price: Number(x.price), mrp: x.mrp === null ? null : Number(x.mrp), stock: x.stock_qty === null ? null : Number(x.stock_qty),
    image: x.image_url ?? null, active: !!x.is_active, weightG: x.pack_weight_g ? Number(x.pack_weight_g) : null,
  }));
}

export async function getKhajurSettings(): Promise<KhajurSettings> {
  const [[r], upiId, upiName] = await Promise.all([
    db().query<RowDataPacket[]>("SELECT * FROM khajur_settings WHERE id=1"), getSiteSetting("khajur_upi_id", ""), getSiteSetting("khajur_upi_name", ""),
  ]);
  const x = r[0] ?? {};
  return {
    whatsapp: String(x.whatsapp ?? "918180053033").replace(/\D/g, ""), deliveryCharge: Number(x.delivery_charge ?? 0),
    freeAbove: x.free_above === null || x.free_above === undefined ? null : Number(x.free_above), deliveryNote: x.delivery_note ?? "", isOpen: x.is_open === undefined ? true : !!x.is_open, upiId, upiName,
  };
}

export const deliveryFor = (subtotal: number, s: KhajurSettings) => (s.freeAbove !== null && subtotal >= s.freeAbove ? 0 : s.deliveryCharge);
