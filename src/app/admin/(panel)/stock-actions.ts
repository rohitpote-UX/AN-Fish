"use server";

import { getTr } from "@/lib/adminLang";
import { revalidatePath } from "next/cache";
import type { RowDataPacket } from "mysql2";
import { z } from "zod";
import { db } from "@/lib/db";
import { canAccessBranch, requireSession, todayIST } from "@/lib/adminAuth";
import { checkFishImage, storeFishImage } from "@/lib/fishImage";

const Row = z.object({
  fishId: z.coerce.number().int().positive(),
  price: z.coerce.number().min(0).max(100000),
  opening: z.coerce.number().min(0).max(100000),
  added: z.coerce.number().min(0).max(100000),
  closing: z.union([z.literal(""), z.coerce.number().min(0).max(100000)]),
  soldOut: z.boolean(),
});

export type SaveState = { ok?: boolean; error?: string; at?: string };

export async function saveStockAction(branchId: number, _p: SaveState, form: FormData): Promise<SaveState> {
  const tr = await getTr();
  const s = await requireSession();
  if (!canAccessBranch(s, branchId)) return { error: tr("या शाखेला परवानगी नाही") };

  const rows = [];
  for (const id of form.getAll("fishId").map(String)) {
    const parsed = Row.safeParse({
      fishId: id,
      price: form.get(`price_${id}`) || 0,
      opening: form.get(`opening_${id}`) || 0,
      added: form.get(`added_${id}`) || 0,
      closing: String(form.get(`closing_${id}`) ?? ""),
      soldOut: form.get(`soldOut_${id}`) === "on",
    });
    if (!parsed.success) return { error: tr("कृपया योग्य आकडे टाका (० किंवा जास्त)") };
    rows.push(parsed.data);
  }

  const day = todayIST();
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const [prevRows] = await conn.query<RowDataPacket[]>(
      "SELECT fish_id, price_per_kg, opening_kg, added_kg, transfer_kg, closing_kg FROM stock_days WHERE branch_id=? AND day=? FOR UPDATE",
      [branchId, day],
    );
    const prev = new Map(prevRows.map((r) => [r.fish_id as number, r]));
    const [wRows] = await conn.query<RowDataPacket[]>(
      "SELECT fish_id, SUM(qty_kg) AS q FROM wastage WHERE branch_id=? AND day=? AND is_deleted=0 GROUP BY fish_id",
      [branchId, day],
    );
    const waste = new Map(wRows.map((r) => [r.fish_id as number, Number(r.q)]));
    const [names] = await conn.query<RowDataPacket[]>("SELECT id, name_mr FROM fish_items");
    const nameOf = new Map(names.map((n) => [n.id as number, n.name_mr as string]));

    // Never allow negative stock: closing can't exceed opening + arrivals ± transfers − wastage.
    for (const r of rows) {
      const max = r.opening + r.added + Number(prev.get(r.fishId)?.transfer_kg ?? 0) - (waste.get(r.fishId) ?? 0);
      if (r.closing !== "" && r.closing > max + 1e-9) {
        await conn.rollback();
        return { error: tr("{0}: क्लोजिंग स्टॉक ({1} kg) सुरुवात + आवक ± हस्तांतरण − वाया गेलेला माल ({2} kg) पेक्षा जास्त असू शकत नाही", nameOf.get(r.fishId), r.closing, max.toFixed(2)) };
      }
      if (r.opening + r.added + Number(prev.get(r.fishId)?.transfer_kg ?? 0) < -1e-9) {
        await conn.rollback();
        return { error: tr("{0}: दुसऱ्या शाखेला पाठवलेला माल वजा केल्यावर स्टॉक शून्यापेक्षा कमी होतो. सुरुवात / आवक तपासा.", nameOf.get(r.fishId)) };
      }
    }

    const log = async (fishId: number, kind: string, from: number | null, to: number | null) => {
      if ((from ?? null) === (to ?? null)) return;
      await conn.query(
        "INSERT INTO stock_movements (branch_id, fish_id, day, kind, prev_value, new_value, created_by) VALUES (?,?,?,?,?,?,?)",
        [branchId, fishId, day, kind, from, to, s.uid],
      );
    };

    for (const r of rows) {
      const p = prev.get(r.fishId);
      const closing = r.closing === "" ? null : r.closing;
      await log(r.fishId, "price", p ? Number(p.price_per_kg) : 0, r.price);
      await log(r.fishId, "opening", p ? Number(p.opening_kg) : 0, r.opening);
      await log(r.fishId, "arrival", p ? Number(p.added_kg) : 0, r.added);
      await log(r.fishId, "closing", p && p.closing_kg !== null ? Number(p.closing_kg) : null, closing);
      await conn.query(
        `INSERT INTO stock_days (branch_id, fish_id, day, price_per_kg, opening_kg, added_kg, closing_kg, sold_out, updated_by)
         VALUES (?,?,?,?,?,?,?,?,?)
         ON DUPLICATE KEY UPDATE price_per_kg=VALUES(price_per_kg), opening_kg=VALUES(opening_kg),
           added_kg=VALUES(added_kg), closing_kg=VALUES(closing_kg), sold_out=VALUES(sold_out), updated_by=VALUES(updated_by)`,
        [branchId, r.fishId, day, r.price, r.opening, r.added, closing, r.soldOut ? 1 : 0, s.uid],
      );
    }
    await conn.commit();
  } catch {
    await conn.rollback();
    return { error: tr("सेव्ह होऊ शकले नाही, पुन्हा प्रयत्न करा") };
  } finally {
    conn.release();
  }
  revalidatePath("/admin", "layout");
  return { ok: true, at: new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }) };
}

// ---------------------------------------------------------------------------------------------
// Add a brand-new fish straight from the stock sheet (it joins the shared fish list of all branches)
// ---------------------------------------------------------------------------------------------
const NewFish = z.object({
  nameMr: z.string().trim().min(2).max(160),
  nameEn: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(40),
  price: z.coerce.number().min(0).max(100000),
  kg: z.coerce.number().min(0).max(100000),
});
export type NewFishState = { ok?: string; error?: string; fishId?: number };

export async function addFishToStockAction(branchId: number, _p: NewFishState, form: FormData): Promise<NewFishState> {
  const tr = await getTr();
  const s = await requireSession();
  if (!canAccessBranch(s, branchId)) return { error: tr("या शाखेला परवानगी नाही") };
  const p = NewFish.safeParse({ nameMr: form.get("nameMr"), nameEn: form.get("nameEn"), category: form.get("category"), price: form.get("price") || 0, kg: form.get("kg") || 0 });
  if (!p.success) return { error: tr("मराठी व English नाव (किमान २ अक्षरे), प्रकार, भाव आणि वजन तपासा") };
  const d = p.data;
  const photo = form.get("image");
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto) { const e = checkFishImage(photo); if (e) return { error: e }; }
  const day = todayIST();
  const conn = await db().getConnection();
  let created: { id: number; name: string } | null = null;
  try {
    await conn.beginTransaction();
    const [cat] = await conn.query<RowDataPacket[]>("SELECT slug FROM categories WHERE slug=?", [d.category]);
    if (!cat[0]) { await conn.rollback(); return { error: tr("प्रकार सापडला नाही") }; }
    const [dup] = await conn.query<RowDataPacket[]>("SELECT id, is_active FROM fish_items WHERE name_mr=? OR LOWER(name_en)=LOWER(?) LIMIT 1", [d.nameMr, d.nameEn]);
    let fishId: number;
    if (dup[0]?.is_active) { await conn.rollback(); return { error: tr("हा मासा आधीच यादीत आहे. खालच्या यादीत «शोधा» मध्ये नाव टाका.") }; }
    if (dup[0]) {
      fishId = Number(dup[0].id); // was hidden earlier: bring it back instead of creating a duplicate
      await conn.query("UPDATE fish_items SET is_active=1, category=? WHERE id=?", [d.category, fishId]);
    } else {
      const base = d.nameEn.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "fish";
      let slug = base;
      for (let i = 2; ; i++) { const [x] = await conn.query<RowDataPacket[]>("SELECT id FROM fish_items WHERE slug=?", [slug]); if (!x[0]) break; slug = `${base}-${i}`; }
      const [mx] = await conn.query<RowDataPacket[]>("SELECT COALESCE(MAX(sort_order),0)+1 AS n FROM fish_items");
      const [ins] = await conn.query<import("mysql2").ResultSetHeader>("INSERT INTO fish_items (slug, name_mr, name_en, category, sort_order) VALUES (?,?,?,?,?)", [slug, d.nameMr, d.nameEn, d.category, mx[0].n]);
      fishId = ins.insertId;
    }
    if (d.price > 0 || d.kg > 0) {
      await conn.query(
        `INSERT INTO stock_days (branch_id, fish_id, day, price_per_kg, added_kg, updated_by) VALUES (?,?,?,?,?,?)
         ON DUPLICATE KEY UPDATE price_per_kg=VALUES(price_per_kg), added_kg=added_kg+VALUES(added_kg), updated_by=VALUES(updated_by)`,
        [branchId, fishId, day, d.price, d.kg, s.uid]);
      if (d.price > 0) await conn.query("INSERT INTO stock_movements (branch_id, fish_id, day, kind, prev_value, new_value, reason, created_by) VALUES (?,?,?,'price',0,?,'नवीन मासा',?)", [branchId, fishId, day, d.price, s.uid]);
      if (d.kg > 0) await conn.query("INSERT INTO stock_movements (branch_id, fish_id, day, kind, prev_value, new_value, reason, created_by) VALUES (?,?,?,'arrival',0,?,'नवीन मासा',?)", [branchId, fishId, day, d.kg, s.uid]);
    }
    await conn.commit();
    created = { id: fishId, name: d.nameMr };
  } catch {
    await conn.rollback();
    return { error: tr("मासा जोडता आला नाही, पुन्हा प्रयत्न करा") };
  } finally {
    conn.release();
  }
  if (!created) return { error: tr("मासा जोडता आला नाही, पुन्हा प्रयत्न करा") };
  if (hasPhoto) await storeFishImage(created.id, photo as File, s.uid);
  revalidatePath("/", "layout");
  return { ok: tr("{0} जोडला", created.name), fishId: created.id };
}
