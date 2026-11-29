import "server-only";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

export type BillLang = "mr" | "en" | "both";
export type BranchSettings = {
  paperMm: 58 | 80; autoPrint: boolean; headerExtra: string; footerText: string; lowStockKg: number;
  billLang: BillLang; footerEn: string; billAddress: string; marginTop: number; marginBottom: number; // margins in mm
};

export const DEFAULT_SETTINGS: BranchSettings = {
  paperMm: 80, autoPrint: false, headerExtra: "", footerText: "धन्यवाद! पुन्हा भेट द्या.", lowStockKg: 3,
  billLang: "both", footerEn: "Thank you! Visit again.", billAddress: "", marginTop: 2, marginBottom: 12,
};

/** Billing / printer settings of one branch (defaults until the owner saves something). */
export async function getBranchSettings(branchId: number): Promise<BranchSettings> {
  const [r] = await db().query<RowDataPacket[]>("SELECT paper_mm, auto_print, header_extra, footer_text, low_stock_kg, bill_lang, footer_en, bill_address, margin_top_mm, margin_bottom_mm FROM branch_settings WHERE branch_id=?", [branchId]);
  const x = r[0];
  if (!x) return DEFAULT_SETTINGS;
  return { paperMm: Number(x.paper_mm) === 58 ? 58 : 80, autoPrint: !!x.auto_print, headerExtra: x.header_extra ?? "", footerText: x.footer_text ?? DEFAULT_SETTINGS.footerText, lowStockKg: Number(x.low_stock_kg ?? 3),
    billLang: x.bill_lang === "mr" || x.bill_lang === "en" ? x.bill_lang : "both", footerEn: x.footer_en ?? DEFAULT_SETTINGS.footerEn, billAddress: x.bill_address ?? "",
    marginTop: Number(x.margin_top_mm ?? 2), marginBottom: Number(x.margin_bottom_mm ?? 12) };
}
