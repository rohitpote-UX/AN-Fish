"use server";

import { getTr } from "@/lib/adminLang";
import { revalidatePath } from "next/cache";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/adminAuth";
import { checkFishImage, storeFishImage } from "@/lib/fishImage";

export type PhotoResult = { ok: true; url: string } | { ok: false; error: string };

/** Upload / replace a fish photo. Any manager or the head office may do it; the photo is shared by all branches. */
export async function uploadFishImageAction(fishId: number, form: FormData): Promise<PhotoResult> {
  const tr = await getTr();
  const s = await requireSession();
  const f = form.get("image");
  const err = checkFishImage(f);
  if (err) return { ok: false, error: err };
  const [r] = await db().query<RowDataPacket[]>("SELECT id FROM fish_items WHERE id=?", [fishId]);
  if (!r[0]) return { ok: false, error: tr("मासा सापडला नाही") };
  const url = await storeFishImage(fishId, f as File, s.uid);
  revalidatePath("/", "layout");
  return { ok: true, url };
}

/** Remove an uploaded photo; the fish falls back to its default picture (if it has one). */
export async function removeFishImageAction(fishId: number): Promise<{ ok: boolean }> {
  await requireSession();
  await db().query("DELETE FROM fish_images WHERE fish_id=?", [fishId]);
  await db().query("UPDATE fish_items SET image_url=NULL WHERE id=? AND image_url LIKE '/api/fish-image/%'", [fishId]);
  revalidatePath("/", "layout");
  return { ok: true };
}
