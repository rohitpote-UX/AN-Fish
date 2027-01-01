"use server";

import { getTr } from "@/lib/adminLang";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { RowDataPacket } from "mysql2";
import { z } from "zod";
import { db } from "@/lib/db";
import { widenOpenTime } from "@/lib/branchColumns";
import { readLatLng } from "@/lib/latLng";
import { adminHref, normalizeLoginId, requireAbnexa, requireSuper } from "@/lib/adminAuth";

export type FormState = { error?: string; ok?: string };

const Create = z.object({
  name: z.string().trim().min(3).max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{3,80}$/, "slug"),
  address: z.string().trim().max(400).optional(),
  lat: z.string().trim().optional(),
  lng: z.string().trim().optional(),
  whatsapp: z.string().trim().regex(/^\d{10,13}$/, "whatsapp"),
  openTime: z.string().trim().max(120).optional(),
  loginId: z.string().trim().toLowerCase().min(5).max(160),
  password: z.string().min(8).max(100),
  monthlyFee: z.coerce.number().min(0).max(10000000).default(0),
});

export async function createBranchAction(_p: FormState, form: FormData): Promise<FormState> {
  const tr = await getTr();
  await requireAbnexa();
  const p = Create.safeParse(Object.fromEntries(form));
  if (!p.success) {
    const f = p.error.issues[0]?.path[0];
    const msg: Record<string, string> = {
      name: tr("शाखेचे नाव किमान ३ अक्षरे असावे"),
      slug: tr("स्लग फक्त इंग्रजी लहान अक्षरे, आकडे आणि '-' (उदा. karad-hq)"),
      whatsapp: tr("WhatsApp नंबर देशकोडासह, फक्त आकडे (उदा. 919876543210)"),
      loginId: tr("लॉगिन आयडी (मोबाईल/ईमेल) किमान ५ अक्षरे"),
      password: tr("पासवर्ड किमान ८ अक्षरे असावा"),
    };
    return { error: msg[String(f)] ?? tr("कृपया माहिती तपासा") };
  }
  const d = p.data;
  const loc = readLatLng(d.lat, d.lng);
  if (loc === "bad") return { error: tr("नकाशावरील लोकेशन चुकीचे आहे, पिन पुन्हा लावा") };

  await widenOpenTime(d.openTime);
  const conn = await db().getConnection();
  let branchId = 0;
  try {
    await conn.beginTransaction();
    const [res] = await conn.query(
      "INSERT INTO branches (slug, name, address, lat, lng, whatsapp, open_time, monthly_fee) VALUES (?,?,?,?,?,?,?,?)",
      [d.slug, d.name, d.address || null, loc?.lat ?? null, loc?.lng ?? null, d.whatsapp, d.openTime || null, d.monthlyFee],
    );
    branchId = (res as { insertId: number }).insertId;
    await conn.query(
      "INSERT INTO users (login_id, name, password_hash, role, branch_id) VALUES (?,?,?,'branch_admin',?)",
      [normalizeLoginId(d.loginId), d.name, await bcrypt.hash(d.password, 12), branchId],
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    const code = (e as { code?: string }).code;
    return { error: code === "ER_DUP_ENTRY" ? tr("हा स्लग किंवा लॉगिन आयडी आधीच वापरात आहे") : tr("शाखा तयार होऊ शकली नाही") };
  } finally {
    conn.release();
  }
  revalidatePath("/", "layout"); // the new store appears on the public website too
  redirect(await adminHref(`/branches/${branchId}`));
}

export async function resetPasswordAction(branchId: number, _p: FormState, form: FormData): Promise<FormState> {
  const tr = await getTr();
  await requireSuper();
  const pw = String(form.get("password") || "");
  if (pw.length < 8 || pw.length > 100) return { error: tr("पासवर्ड किमान ८ अक्षरे असावा") };
  await db().query("UPDATE users SET password_hash=? WHERE branch_id=? AND role='branch_admin'", [await bcrypt.hash(pw, 12), branchId]);
  return { ok: tr("नवीन पासवर्ड सेव्ह झाला") };
}

/** While a branch is closed nobody of that branch can log in (checked at login and in getSession). Each user's own on/off switch is not touched. */
export async function toggleBranchAction(branchId: number) {
  await requireAbnexa();
  await db().query("UPDATE branches SET is_active = 1 - is_active WHERE id=?", [branchId]);
  revalidatePath("/", "layout"); // a closed store disappears from the public website
}

const Pay = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  amount: z.coerce.number().gt(0).max(10000000),
  paidOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  method: z.string().trim().max(40).optional(),
  note: z.string().trim().max(200).optional(),
});

/** A second payment for the same month is added to the first one. */
export async function recordPaymentAction(branchId: number, _p: FormState, form: FormData): Promise<FormState> {
  const tr = await getTr();
  const s = await requireAbnexa();
  const p = Pay.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: tr("महिना, रक्कम आणि तारीख तपासा") };
  const d = p.data;
  await db().query(
    `INSERT INTO branch_payments (branch_id, month, amount, month_fee, paid_on, method, note, created_by) SELECT id, ?, ?, monthly_fee, ?, ?, ?, ? FROM branches WHERE id=?
     ON DUPLICATE KEY UPDATE amount=amount+VALUES(amount), paid_on=VALUES(paid_on), method=COALESCE(VALUES(method), method),
       note=LEFT(CONCAT_WS(' · ', note, VALUES(note)), 200), created_by=VALUES(created_by)`,
    [d.month, d.amount, d.paidOn, d.method || null, d.note || null, s.uid, branchId],
  );
  const [r] = await db().query<RowDataPacket[]>("SELECT amount, month_fee FROM branch_payments WHERE branch_id=? AND month=?", [branchId, d.month]);
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  const total = Number(r[0]?.amount ?? 0), left = r[0]?.month_fee == null ? 0 : Number(r[0].month_fee) - total;
  revalidatePath("/admin", "layout");
  return { ok: tr("{0}: {1} नोंदवले · एकूण {2}{3}", d.month, inr(d.amount), inr(total), left > 0 ? tr(" · बाकी {0}", inr(left)) : tr(" · पूर्ण जमा")) };
}

export async function deletePaymentAction(paymentId: number) {
  await requireAbnexa();
  await db().query("DELETE FROM branch_payments WHERE id=?", [paymentId]);
  revalidatePath("/admin", "layout");
}

export async function setFeeAction(branchId: number, _p: FormState, form: FormData): Promise<FormState> {
  const tr = await getTr();
  await requireAbnexa();
  const fee = Number(form.get("fee"));
  if (!Number.isFinite(fee) || fee < 0 || fee > 10000000) return { error: tr("रक्कम चुकीची आहे") };
  await db().query("UPDATE branches SET monthly_fee=? WHERE id=?", [fee, branchId]);
  revalidatePath("/admin", "layout");
  return { ok: tr("मासिक फी सेव्ह झाली") };
}
