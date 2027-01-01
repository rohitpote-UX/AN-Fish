"use server";

import { getTr } from "@/lib/adminLang";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { canAccessBranch, requireSession } from "@/lib/adminAuth";

export type SettingsState = { ok?: string; error?: string };

const Schema = z.object({
  paper: z.enum(["58", "80"]),
  headerExtra: z.string().trim().max(120).optional(),
  footerText: z.string().trim().min(1).max(120),
  lowStock: z.coerce.number().min(0).max(1000),
  billLang: z.enum(["mr", "en", "both"]),
  footerEn: z.string().trim().min(1).max(120),
  billAddress: z.string().trim().max(80).optional(),
  marginTop: z.coerce.number().int().min(0).max(40),
  marginBottom: z.coerce.number().int().min(0).max(40),
});

export async function saveSettingsAction(branchId: number, _p: SettingsState, form: FormData): Promise<SettingsState> {
  const tr = await getTr();
  const s = await requireSession();
  if (!canAccessBranch(s, branchId)) return { error: tr("या शाखेला परवानगी नाही") };
  const p = Schema.safeParse({ paper: form.get("paper"), headerExtra: form.get("headerExtra") ?? "", footerText: form.get("footerText"), lowStock: form.get("lowStock") || 3,
    billLang: form.get("billLang") || "both", footerEn: form.get("footerEn") || "Thank you! Visit again.", billAddress: form.get("billAddress") ?? "", marginTop: form.get("marginTop") ?? 2, marginBottom: form.get("marginBottom") ?? 12 });
  if (!p.success) return { error: tr("कागदाची रुंदी आणि शेवटची ओळ तपासा (जास्तीत जास्त १२० अक्षरे)") };
  await db().query(
    `INSERT INTO branch_settings (branch_id, paper_mm, auto_print, header_extra, footer_text, low_stock_kg, bill_lang, footer_en, bill_address, margin_top_mm, margin_bottom_mm, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE paper_mm=VALUES(paper_mm), auto_print=VALUES(auto_print), header_extra=VALUES(header_extra), footer_text=VALUES(footer_text), low_stock_kg=VALUES(low_stock_kg),
       bill_lang=VALUES(bill_lang), footer_en=VALUES(footer_en), bill_address=VALUES(bill_address), margin_top_mm=VALUES(margin_top_mm), margin_bottom_mm=VALUES(margin_bottom_mm), updated_by=VALUES(updated_by)`,
    [branchId, Number(p.data.paper), form.get("autoPrint") === "on" ? 1 : 0, p.data.headerExtra || null, p.data.footerText, p.data.lowStock, p.data.billLang, p.data.footerEn, p.data.billAddress || null, p.data.marginTop, p.data.marginBottom, s.uid],
  );
  revalidatePath("/admin", "layout");
  return { ok: tr("सेटिंग्ज सेव्ह झाल्या. सर्व काउंटरवर लगेच लागू.") };
}
