"use server";

import { getTr } from "@/lib/adminLang";
import { revalidatePath } from "next/cache";
import type { ResultSetHeader } from "mysql2";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSuper, todayIST } from "@/lib/adminAuth";

const ACC = /^(cash:\d+|bank|supplier:\d+|creditor:other|debtor:khajur|debtor:counter:\d+|capital|drawings|opening:diff|income:(other|delivery|cashover)|purchase:(fish|khajur)|direct:freight|exp:[a-z_]+|c:\d+)$/;
const Voucher = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kind: z.enum(["opening", "contra", "capital", "drawings", "payment", "receipt", "journal"]),
  branchId: z.number().int().positive().nullable(),
  narration: z.string().trim().max(250).optional(),
  lines: z.array(z.object({ account: z.string().regex(ACC), debit: z.number().min(0).max(1e10), credit: z.number().min(0).max(1e10) })).min(1).max(60),
});
export type VResult = { ok: true; id: number } | { ok: false; error: string };

/**
 * Manual voucher (things the shop software cannot know by itself). Debit must equal credit.
 * An «opening balance» voucher is balanced automatically against «सुरुवातीच्या शिलकीतील फरक».
 */
export async function createVoucherAction(input: z.input<typeof Voucher>): Promise<VResult> {
  const tr = await getTr();
  const s = await requireSuper();
  const p = Voucher.safeParse(input);
  if (!p.success) return { ok: false, error: tr("तारीख, खाते आणि रक्कम तपासा") };
  const d = p.data;
  if (d.day > todayIST()) return { ok: false, error: tr("भविष्यातील तारीख चालणार नाही") };
  const lines = d.lines.filter((l) => l.debit > 0 || l.credit > 0).map((l) => ({ ...l, debit: Math.round(l.debit * 100) / 100, credit: Math.round(l.credit * 100) / 100 }));
  if (!lines.length) return { ok: false, error: tr("किमान एका खात्यात रक्कम टाका") };
  if (lines.some((l) => l.debit > 0 && l.credit > 0)) return { ok: false, error: tr("एका ओळीत नावे किंवा जमा — दोन्ही नाही") };
  const dr = lines.reduce((a, l) => a + l.debit, 0), cr = lines.reduce((a, l) => a + l.credit, 0);
  if (d.kind === "opening") {
    const diff = Math.round((dr - cr) * 100) / 100;
    if (Math.abs(diff) >= 0.01) lines.push({ account: "opening:diff", debit: diff < 0 ? -diff : 0, credit: diff > 0 ? diff : 0 });
  } else if (Math.abs(dr - cr) >= 0.01) {
    return { ok: false, error: tr("नावे (₹{0}) आणि जमा (₹{1}) समान असायला हवे", dr.toLocaleString("en-IN"), cr.toLocaleString("en-IN")) };
  }
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const [v] = await conn.query<ResultSetHeader>("INSERT INTO acc_vouchers (day, kind, branch_id, narration, created_by) VALUES (?,?,?,?,?)", [d.day, d.kind, d.branchId, d.narration || null, s.uid]);
    for (const l of lines) await conn.query("INSERT INTO acc_voucher_lines (voucher_id, account, debit, credit) VALUES (?,?,?,?)", [v.insertId, l.account, l.debit, l.credit]);
    await conn.commit();
    revalidatePath("/admin", "layout");
    return { ok: true, id: v.insertId };
  } catch {
    await conn.rollback();
    return { ok: false, error: tr("नोंद सेव्ह झाली नाही") };
  } finally {
    conn.release();
  }
}

export async function deleteVoucherAction(id: number) {
  await requireSuper();
  await db().query("UPDATE acc_vouchers SET is_deleted=1 WHERE id=?", [id]);
  revalidatePath("/admin", "layout");
}

export async function createAccountAction(name: string, grp: string): Promise<{ ok: boolean; error?: string; code?: string }> {
  const tr = await getTr();
  await requireSuper();
  const n = name.trim();
  if (n.length < 2 || n.length > 120 || !["asset", "liability", "equity", "income", "expense"].includes(grp)) return { ok: false, error: tr("खात्याचे नाव आणि गट तपासा") };
  const [r] = await db().query<ResultSetHeader>("INSERT INTO acc_accounts (name, grp) VALUES (?,?)", [n, grp]);
  revalidatePath("/admin", "layout");
  return { ok: true, code: `c:${r.insertId}` };
}
