import { getTr } from "@/lib/adminLang";
import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { adminHref, requireSession } from "@/lib/adminAuth";
import { getBranchSettings } from "@/lib/branchSettings";
import { sampleBill } from "@/lib/pos";
import { SettingsForm } from "./SettingsForm";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  const tr = await getTr();
  const s = await requireSession();
  const sp = await searchParams;
  const isHead = s.role === "abnexa" || s.role === "super_admin";
  const [branches] = await db().query<RowDataPacket[]>(isHead ? "SELECT id, slug, name, address, whatsapp FROM branches ORDER BY id" : "SELECT id, slug, name, address, whatsapp FROM branches WHERE id=?", isHead ? [] : [s.branchId ?? 0]);
  const chosen = isHead && /^\d+$/.test(sp.branch ?? "") ? Number(sp.branch) : null;
  const b = branches.find((x) => x.id === chosen) ?? branches[0];
  if (!b) return <p className="p-10 text-center text-[#7A8794]">{tr("शाखा सापडली नाही.")}</p>;

  const settings = await getBranchSettings(b.id);
  const short = (n: string) => n.replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "");
  // Preview with the branch's real fish and latest prices so the sample looks like a real bill
  const [fr] = await db().query<RowDataPacket[]>(
    `SELECT f.name_mr, f.name_en, COALESCE((SELECT sd.price_per_kg FROM stock_days sd WHERE sd.fish_id=f.id AND sd.branch_id=? AND sd.price_per_kg>0 ORDER BY sd.day DESC LIMIT 1),0) AS price
     FROM fish_items f WHERE f.is_active=1 ORDER BY f.sort_order, f.id LIMIT 2`, [b.id]);
  const sample = sampleBill({ id: b.id, slug: b.slug, name: String(b.name), address: b.address, whatsapp: b.whatsapp }, fr.map((x) => ({ mr: String(x.name_mr), en: String(x.name_en ?? x.name_mr), rate: Number(x.price) })));
  const base = await adminHref("/settings");

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">{tr("बिलिंग सेटिंग्ज")}</h1>
        <p className="text-sm text-[#7A8794]">{tr(short(String(b.name)))}{" "}{tr("· थर्मल प्रिंटरचा कागद, आपोआप प्रिंट आणि बिलावरचा मजकूर, सगळे एकाच ठिकाणी")}</p>
      </div>
      {isHead && (
        <div className="flex flex-wrap gap-2 print:hidden">
          {branches.map((x) => <Link key={x.id} href={`${base}?branch=${x.id}`} className={`rounded-full px-3.5 py-2 text-sm font-bold ${x.id === b.id ? "bg-[#071D2B] text-white" : "bg-white ring-1 ring-[#172B3A]/12"}`}>{tr(short(String(x.name)))}</Link>)}
        </div>
      )}
      <SettingsForm key={b.id} branchId={b.id} initial={settings} sample={sample} />
    </div>
  );
}
