"use server";

import { revalidatePath } from "next/cache";
import type { RowDataPacket } from "mysql2";
import { z } from "zod";
import { db } from "@/lib/db";
import { canAccessBranch, requireSession, todayIST } from "@/lib/adminAuth";
import { checkFishImage, storeFishImage } from "@/lib/fishImage";
import { lockBranch } from "@/lib/branchLock";
import { STALE_PAGE } from "@/lib/stalePage";
import { mergeStock, type StockField, type StockVals } from "./stock-editor/merge";

const Row = z.object({
  fishId: z.coerce.number().int().positive(),
  price: z.coerce.number().min(0).max(100000),
  opening: z.coerce.number().min(0).max(100000),
  added: z.coerce.number().min(0).max(100000),
  closing: z.union([z.literal(""), z.coerce.number().min(0).max(100000)]),
  soldOut: z.boolean(),
});

export type SaveState = { ok?: boolean; error?: string; at?: string; conflicts?: { fishId: number; field: StockField }[] };

const FIELD_MR: Record<StockField, string> = { price: "भाव", opening: "सुरुवात", added: "नवीन आवक", closing: "क्लोजिंग", soldOut: "विक्रीसाठी" };

export async function saveStockAction(branchId: number, _p: SaveState, form: FormData): Promise<SaveState> {
  const s = await requireSession();
  if (!canAccessBranch(s, branchId)) return { error: "या शाखेला परवानगी नाही" };

  // A sheet left open overnight still holds yesterday's numbers.
  if (form.get("day") !== todayIST()) { revalidatePath("/admin", "layout"); return { error: STALE_PAGE }; }

  // `seen_…` fields carry what the screen showed before the user typed, so we can tell their changes from stale numbers.
  const read = (id: string, pre: string) => {
    const parsed = Row.safeParse({
      fishId: id,
      price: form.get(`${pre}price_${id}`) || 0,
      opening: form.get(`${pre}opening_${id}`) || 0,
      added: form.get(`${pre}added_${id}`) || 0,
      closing: String(form.get(`${pre}closing_${id}`) ?? ""),
      soldOut: form.get(`${pre}soldOut_${id}`) === "on",
    });
    if (!parsed.success) return null;
    const { fishId, closing, ...rest } = parsed.data;
    return { fishId, vals: { ...rest, closing: closing === "" ? null : closing } satisfies StockVals };
  };
  const input: { fishId: number; mine: StockVals; seen: StockVals }[] = [];
  for (const id of form.getAll("fishId").map(String)) {
    if (!form.has(`seen_price_${id}`)) return { error: "पेज जुने झाले आहे. पेज रिफ्रेश करून पुन्हा सेव्ह करा." };
    const mine = read(id, ""), seen = read(id, "seen_");
    if (!mine || !seen) return { error: "कृपया योग्य आकडे टाका (० किंवा जास्त)" };
    input.push({ fishId: mine.fishId, mine: mine.vals, seen: seen.vals });
  }

  const day = todayIST();
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    await lockBranch(conn, branchId);
    const [prevRows] = await conn.query<RowDataPacket[]>(
      "SELECT fish_id, price_per_kg, opening_kg, added_kg, transfer_kg, closing_kg, sold_out FROM stock_days WHERE branch_id=? AND day=? FOR UPDATE",
      [branchId, day],
    );
    const prev = new Map(prevRows.map((r) => [r.fish_id as number, r]));
    const [wRows] = await conn.query<RowDataPacket[]>(
      "SELECT fish_id, SUM(qty_kg) AS q FROM wastage WHERE branch_id=? AND day=? AND is_deleted=0 GROUP BY fish_id",
      [branchId, day],
    );
    const waste = new Map(wRows.map((r) => [r.fish_id as number, Number(r.q)]));
    const [bRows] = await conn.query<RowDataPacket[]>(
      "SELECT bi.fish_id, SUM(bi.qty_kg) AS q FROM bill_items bi JOIN bills bl ON bl.id=bi.bill_id WHERE bl.branch_id=? AND bl.bill_day=? AND bl.is_void=0 GROUP BY bi.fish_id",
      [branchId, day],
    );
    const billed = new Map(bRows.map((r) => [r.fish_id as number, Number(r.q)]));
    const [names] = await conn.query<RowDataPacket[]>("SELECT id, name_mr FROM fish_items");
    const nameOf = new Map(names.map((n) => [n.id as number, n.name_mr as string]));

    // Keep changes made elsewhere (purchases, another device) since this sheet was opened.
    const conflicts: NonNullable<SaveState["conflicts"]> = [];
    const rows = input.map(({ fishId, mine, seen }) => {
      const p = prev.get(fishId);
      const now: StockVals | null = p ? { price: Number(p.price_per_kg), opening: Number(p.opening_kg), added: Number(p.added_kg), closing: p.closing_kg === null ? null : Number(p.closing_kg), soldOut: !!p.sold_out } : null;
      const m = mergeStock(mine, seen, now);
      for (const field of m.conflicts) conflicts.push({ fishId, field });
      return { fishId, ...m.vals };
    });
    if (conflicts.length) {
      await conn.rollback();
      revalidatePath("/admin", "layout"); // send the current numbers back with this response
      const list = conflicts.slice(0, 3).map((c) => `${nameOf.get(c.fishId)} (${FIELD_MR[c.field]})`).join(", ");
      return { conflicts, error: `${list}${conflicts.length > 3 ? ` +${conflicts.length - 3}` : ""}: तुम्ही भरत असताना हा आकडा दुसरीकडून बदलला. आता नवीन आकडा दिसत आहे — तपासा आणि पुन्हा सेव्ह करा.` };
    }

    // Never allow negative stock: closing can't exceed opening + arrivals ± transfers − wastage.
    for (const r of rows) {
      const max = r.opening + r.added + Number(prev.get(r.fishId)?.transfer_kg ?? 0) - (waste.get(r.fishId) ?? 0);
      if (r.closing !== null && r.closing > max + 1e-9) {
        await conn.rollback();
        return { error: `${nameOf.get(r.fishId)}: क्लोजिंग स्टॉक (${r.closing} kg) सुरुवात + आवक ± हस्तांतरण − वाया गेलेला माल (${max.toFixed(2)} kg) पेक्षा जास्त असू शकत नाही` };
      }
      if (r.opening + r.added + Number(prev.get(r.fishId)?.transfer_kg ?? 0) < -1e-9) {
        await conn.rollback();
        return { error: `${nameOf.get(r.fishId)}: दुसऱ्या शाखेला पाठवलेला माल वजा केल्यावर स्टॉक शून्यापेक्षा कमी होतो. सुरुवात / आवक तपासा.` };
      }
      // Lowering opening / arrivals can't go below what is already sold on bills or wasted.
      const p = prev.get(r.fishId), used = (waste.get(r.fishId) ?? 0) + (billed.get(r.fishId) ?? 0);
      if (p && r.opening + r.added < Number(p.opening_kg) + Number(p.added_kg) - 1e-9 && max - (billed.get(r.fishId) ?? 0) < -1e-9) {
        await conn.rollback();
        return { error: `${nameOf.get(r.fishId)}: ${used.toFixed(2)} kg आधीच विकले / वाया गेले आहे, म्हणून स्टॉक त्यापेक्षा कमी करता येत नाही. सुरुवात / आवक तपासा.` };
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
      await log(r.fishId, "price", p ? Number(p.price_per_kg) : 0, r.price);
      await log(r.fishId, "opening", p ? Number(p.opening_kg) : 0, r.opening);
      await log(r.fishId, "arrival", p ? Number(p.added_kg) : 0, r.added);
      await log(r.fishId, "closing", p && p.closing_kg !== null ? Number(p.closing_kg) : null, r.closing);
      await conn.query(
        `INSERT INTO stock_days (branch_id, fish_id, day, price_per_kg, opening_kg, added_kg, closing_kg, sold_out, updated_by)
         VALUES (?,?,?,?,?,?,?,?,?)
         ON DUPLICATE KEY UPDATE price_per_kg=VALUES(price_per_kg), opening_kg=VALUES(opening_kg),
           added_kg=VALUES(added_kg), closing_kg=VALUES(closing_kg), sold_out=VALUES(sold_out), updated_by=VALUES(updated_by)`,
        [branchId, r.fishId, day, r.price, r.opening, r.added, r.closing, r.soldOut ? 1 : 0, s.uid],
      );
    }
    await conn.commit();
  } catch {
    await conn.rollback();
    return { error: "सेव्ह होऊ शकले नाही, पुन्हा प्रयत्न करा" };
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
  const s = await requireSession();
  if (!canAccessBranch(s, branchId)) return { error: "या शाखेला परवानगी नाही" };
  const p = NewFish.safeParse({ nameMr: form.get("nameMr"), nameEn: form.get("nameEn"), category: form.get("category"), price: form.get("price") || 0, kg: form.get("kg") || 0 });
  if (!p.success) return { error: "मराठी व English नाव (किमान २ अक्षरे), प्रकार, भाव आणि वजन तपासा" };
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
    if (!cat[0]) { await conn.rollback(); return { error: "प्रकार सापडला नाही" }; }
    const [dup] = await conn.query<RowDataPacket[]>("SELECT id, is_active FROM fish_items WHERE name_mr=? OR LOWER(name_en)=LOWER(?) LIMIT 1", [d.nameMr, d.nameEn]);
    let fishId: number;
    if (dup[0]?.is_active) { await conn.rollback(); return { error: "हा मासा आधीच यादीत आहे. खालच्या यादीत «शोधा» मध्ये नाव टाका." }; }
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
    return { error: "मासा जोडता आला नाही, पुन्हा प्रयत्न करा" };
  } finally {
    conn.release();
  }
  if (!created) return { error: "मासा जोडता आला नाही, पुन्हा प्रयत्न करा" };
  if (hasPhoto) await storeFishImage(created.id, photo as File, s.uid);
  revalidatePath("/", "layout");
  return { ok: `${created.name} जोडला`, fishId: created.id };
}
