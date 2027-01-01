import { getTr } from "@/lib/adminLang";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/adminAuth";
import { SPECIES_LIST } from "@/data/species";
import { FishCatalog } from "./FishCatalog";

/** Every fish with its photo. One photo per fish, shared by all branches, billing and the website. */
export default async function FishPage() {
  const tr = await getTr();
  await requireSession();
  const [fish] = await db().query<RowDataPacket[]>("SELECT id, slug, name_mr, name_en, category, image_url, is_active FROM fish_items ORDER BY is_active DESC, sort_order, id");
  const [cats] = await db().query<RowDataPacket[]>("SELECT slug, name_mr FROM categories ORDER BY id");
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">{tr("मासे व फोटो")}</h1>
        <p className="text-sm text-[#7A8794]">{tr("सर्व माशांची यादी. फोटोवर टॅप करून नवीन फोटो जोडा / बदला — तो सर्व शाखांच्या बिलिंग, स्टॉक आणि वेबसाइटवर लगेच दिसतो.")}</p>
      </div>
      <FishCatalog
        cats={cats.map((c) => ({ slug: String(c.slug), name: String(c.name_mr) }))}
        fish={fish.map((f) => ({
          id: Number(f.id), nameMr: String(f.name_mr), nameEn: String(f.name_en), category: f.category ?? null, active: !!f.is_active,
          uploaded: String(f.image_url ?? "").startsWith("/api/fish-image/"),
          image: f.image_url || SPECIES_LIST.find((s) => s.slug === f.slug)?.image || null,
        }))}
      />
    </div>
  );
}
