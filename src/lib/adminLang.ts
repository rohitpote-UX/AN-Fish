import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { BRANCHES_LIST } from "@/data/branches";
import { shortBranch } from "@/lib/branchName";
import { ADMIN_LANG_COOKIE, trFor, type AdminLang, type Names } from "@/lib/adminTr";

/** Language chosen with the switch in the admin header (Marathi unless changed). */
export const getAdminLang = cache(async (): Promise<AdminLang> => ((await cookies()).get(ADMIN_LANG_COOKIE)?.value === "en" ? "en" : "mr"));

/** English names of fish, dates, categories and branches, so they follow the chosen language too. Empty in Marathi. */
export const getAdminNames = cache(async (): Promise<Names> => {
  if ((await getAdminLang()) !== "en") return {};
  const names: Names = {};
  for (const b of BRANCHES_LIST) {
    names[b.nameMr] = b.nameEn;
    names[shortBranch(b.nameMr)] = b.nameEn.replace(/^AN Fish World\s*—\s*/, "");
  }
  for (const table of ["categories", "fish_items", "khajur_products"]) {
    try {
      const [rows] = await db().query<RowDataPacket[]>("SELECT name_mr, name_en FROM ??", [table]);
      for (const r of rows) if (r.name_mr && r.name_en) names[String(r.name_mr)] = String(r.name_en);
    } catch { /* these names then stay in Marathi */ }
  }
  return names;
});

/** Translator for admin pages and actions. Client components use useTr() from components/admin/Lang. */
export const getTr = cache(async () => trFor(await getAdminLang(), await getAdminNames()));
