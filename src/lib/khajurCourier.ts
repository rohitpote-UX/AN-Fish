import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { getSiteSetting, setSiteSetting } from "@/lib/siteSettings";
import { ensureKhajurColumns } from "@/lib/khajurColumns";
import { PINCODE } from "@/lib/khajurShared";
import { cancelShipment, placeShipment, sfxOn, sfxTest, trackShipment, type Pickup } from "@/lib/shadowfax";

/** Khajur orders ↔ Shadowfax shipments. Errors are Marathi texts that the admin passes through tr(). */
export type CourierResult = { ok: true } | { ok: false; error: string; detail?: string };

export async function getPickup(): Promise<Pickup> {
  const [type, name, contact, address, city, pincode] = await Promise.all(["type", "name", "contact", "address", "city", "pincode"].map((k) => getSiteSetting(`sfx_${k}`, "")));
  return { type: type === "seller" ? "seller" : "warehouse", name, contact, address, city, pincode };
}
export async function savePickup(p: Pickup) {
  for (const [k, v] of Object.entries(p)) await setSiteSetting(`sfx_${k}`, v);
}

/** A shipment booked on staging means nothing once the live token is in. */
const real = (o: RowDataPacket) => !!o.sfx_awb && !(Number(o.sfx_test) === 1 && !sfxTest());

/** `city` is only needed for orders taken before the website asked for it. */
export async function bookOrder(id: number, city = ""): Promise<CourierResult> {
  if (!sfxOn()) return { ok: false, error: "Shadowfax जोडलेले नाही" };
  if (!(await ensureKhajurColumns())) return { ok: false, error: "डेटाबेसमध्ये बदल करता आला नाही" };
  const pickup = await getPickup();
  if (!pickup.name || !pickup.contact || !pickup.address || !pickup.city || !PINCODE.test(pickup.pincode)) return { ok: false, error: "आधी खजूर उत्पादने पानावर पार्सल उचलण्याचा पत्ता भरा" };

  const ref = `KH-${id}-${Date.now().toString(36)}`;
  let o: RowDataPacket, items: RowDataPacket[], oldRef: string | null = null;
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const fail = async (error: string): Promise<CourierResult> => { await conn.rollback(); return { ok: false, error }; };
    const [r] = await conn.query<RowDataPacket[]>("SELECT *, sfx_at < NOW() - INTERVAL 2 MINUTE AS stale FROM khajur_orders WHERE id=? FOR UPDATE", [id]);
    o = r[0];
    if (!o || o.status !== "confirmed") return await fail("फक्त कन्फर्म ऑर्डर Shadowfax ला पाठवता येते");
    if (Number(o.paid_amount) < Number(o.total) - 0.01) return await fail("आधी पूर्ण पेमेंट नोंदवा, मग ऑर्डर पुढे पाठवा");
    if (real(o)) return await fail("ही ऑर्डर आधीच Shadowfax ला पाठवली आहे");
    if (o.sfx_status === "booking" && !Number(o.stale)) return await fail("बुकिंग चालू आहे, थोडे थांबा");
    if (!o.city && city.trim().length >= 2) {
      o.city = city.trim().slice(0, 50);
      await conn.query("UPDATE khajur_orders SET city=? WHERE id=?", [o.city, id]);
    }
    if (!PINCODE.test(String(o.pincode ?? "")) || !o.city) return await fail("या ऑर्डरमध्ये पिनकोड किंवा गाव नाही");
    [items] = await conn.query<RowDataPacket[]>("SELECT i.product_id, i.name, i.price, i.qty, p.name_en, p.pack_weight_g FROM khajur_order_items i JOIN khajur_products p ON p.id=i.product_id WHERE i.order_id=?", [id]);
    if (items.some((i) => !Number(i.pack_weight_g))) return await fail("खजूर उत्पादनात पॅकिंगसह वजन (ग्रॅम) भरा");
    // an earlier attempt without a clear answer may have gone through
    if ((o.sfx_status === "booking" || o.sfx_status === "unsure") && !(Number(o.sfx_test) === 1 && !sfxTest())) oldRef = o.sfx_ref;
    await conn.query("UPDATE khajur_orders SET sfx_status='booking', sfx_at=NOW() WHERE id=?", [id]);
    await conn.commit();
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }

  if (oldRef) {
    const c = await cancelShipment(oldRef, "Duplicate booking");
    if (typeof c === "object") {
      await db().query("UPDATE khajur_orders SET sfx_status='unsure' WHERE id=?", [id]);
      return { ok: false, error: "Shadowfax कडून उत्तर आले नाही, थोड्या वेळाने पुन्हा प्रयत्न करा", detail: c.error };
    }
  }
  // the reference is saved before asking, so a crash in between can still be cleaned up
  await db().query("UPDATE khajur_orders SET sfx_ref=?, sfx_test=?, sfx_awb=NULL, sfx_track_url=NULL WHERE id=?", [ref, sfxTest() ? 1 : 0, id]);
  const res = await placeShipment({
    ref, value: Number(o.subtotal), weightG: items.reduce((a, i) => a + Number(i.pack_weight_g) * Number(i.qty), 0), pickup,
    customer: { name: String(o.customer_name), phone: String(o.customer_phone), address: [o.address, o.area].filter(Boolean).join(", "), city: String(o.city), pincode: String(o.pincode) },
    items: items.map((i) => ({ id: Number(i.product_id), name: String(i.name_en || i.name), price: Number(i.price), qty: Number(i.qty) })),
  });
  if (res.ok) {
    await db().query("UPDATE khajur_orders SET sfx_awb=?, sfx_status='new', sfx_text='New', sfx_at=NOW() WHERE id=?", [res.awb, id]);
    return { ok: true };
  }
  await db().query("UPDATE khajur_orders SET sfx_status=?, sfx_text=NULL, sfx_at=NOW() WHERE id=?", [res.unsure ? "unsure" : null, id]);
  return res.unsure ? { ok: false, error: "Shadowfax कडून उत्तर आले नाही, थोड्या वेळाने पुन्हा प्रयत्न करा" } : { ok: false, error: "Shadowfax ने ऑर्डर घेतली नाही", detail: res.error };
}

/** Cancels the shipment (if there is one) so the order can be cancelled or booked again. */
export async function unbookOrder(id: number, why: string): Promise<CourierResult> {
  const [r] = await db().query<RowDataPacket[]>("SELECT * FROM khajur_orders WHERE id=?", [id]);
  const o = r[0];
  const open = o && (real(o) || ((o.sfx_status === "booking" || o.sfx_status === "unsure") && !!o.sfx_ref && !(Number(o.sfx_test) === 1 && !sfxTest())));
  if (!open) return { ok: true };
  if (o.sfx_status === "delivered") return { ok: false, error: "पार्सल पोहोचले आहे, रद्द करता येत नाही" };
  if (!sfxOn()) return { ok: false, error: "Shadowfax जोडलेले नाही" };
  const c = await cancelShipment(String(o.sfx_awb ?? o.sfx_ref), why);
  if (typeof c === "object") return { ok: false, error: "Shadowfax बुकिंग रद्द झाले नाही", detail: c.error };
  await db().query("UPDATE khajur_orders SET sfx_awb=NULL, sfx_ref=NULL, sfx_status=NULL, sfx_text=NULL, sfx_track_url=NULL, sfx_at=NOW() WHERE id=?", [id]);
  return { ok: true };
}

/** From these on, the parcel has left the shop. */
const LEFT = ["picked", "recd_at_fwd_hub", "assigned_for_delivery", "ofd", "cid", "nc", "na", "on_hold", "reopen_ndr"];

/** Reads the latest status from Shadowfax; the order itself only ever moves forward. */
export async function syncOrder(id: number): Promise<CourierResult> {
  const [r] = await db().query<RowDataPacket[]>("SELECT * FROM khajur_orders WHERE id=?", [id]);
  const o = r[0];
  if (!o || !sfxOn() || !real(o)) return { ok: false, error: "Shadowfax बुकिंग सापडले नाही" };
  const t = await trackShipment(String(o.sfx_awb));
  // the AWB in WHERE: the shipment may have been cancelled meanwhile
  await db().query(`UPDATE khajur_orders SET sfx_at=NOW()${t ? ", sfx_status=?, sfx_text=?, sfx_track_url=COALESCE(?, sfx_track_url)" : ""} WHERE id=? AND sfx_awb=?`, [...(t ? [t.status, t.text, t.url] : []), id, o.sfx_awb]);
  if (!t) return { ok: false, error: "Shadowfax कडून स्थिती मिळाली नाही" };
  if (t.status === "delivered") await db().query("UPDATE khajur_orders SET status='delivered', delivered_at=NOW() WHERE id=? AND sfx_awb=? AND status IN ('confirmed','out_for_delivery')", [id, o.sfx_awb]);
  else if (LEFT.includes(t.status)) await db().query("UPDATE khajur_orders SET status='out_for_delivery' WHERE id=? AND sfx_awb=? AND status='confirmed'", [id, o.sfx_awb]);
  return { ok: true };
}

/** Called after the admin order page is shown: refreshes a few shipments not checked for 15 minutes. */
export async function syncStale() {
  if (!sfxOn()) return;
  try {
    const [r] = await db().query<RowDataPacket[]>(
      "SELECT id FROM khajur_orders WHERE sfx_awb IS NOT NULL AND sfx_test=? AND status IN ('confirmed','out_for_delivery') AND sfx_at < NOW() - INTERVAL 15 MINUTE AND COALESCE(sfx_status,'') NOT IN ('rts_d','rto_d','lost') ORDER BY sfx_at LIMIT 5", [sfxTest() ? 1 : 0]);
    await Promise.all(r.map((x) => syncOrder(Number(x.id))));
  } catch { /* columns not there yet, or no connection: the next visit tries again */ }
}
