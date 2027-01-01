import type { RowDataPacket } from "mysql2";
import { getTr } from "@/lib/adminLang";
import { db } from "@/lib/db";
import { adminHref, requireSuper, todayIST } from "@/lib/adminAuth";
import { shortBranch } from "@/lib/branchName";
import { loadStock } from "@/lib/stock";
import { StockEditor } from "../StockEditor";
import { BranchPicker } from "./BranchPicker";

/** Head office: choose a branch and fill only its stock for today. Branch details, logins and billing stay on the branch page. */
export default async function DailyStockPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const tr = await getTr();
  await requireSuper();
  const sp = await searchParams;
  const day = todayIST();
  const [branches] = await db().query<RowDataPacket[]>(
    `SELECT b.id, b.name, (SELECT COUNT(*) FROM stock_days sd WHERE sd.branch_id=b.id AND sd.day=? AND sd.price_per_kg>0) AS filled
     FROM branches b WHERE b.is_active=1 ORDER BY b.id`, [day]);
  const current = branches.find((b) => String(b.id) === sp.branch);
  const sheet = current ? await loadStock(Number(current.id)) : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">{tr("रोजचा स्टॉक भरा")}</h1>
        <p className="text-sm text-[#7A8794]">{tr("शाखा निवडा आणि तिचे आजचे मासे, भाव आणि kg भरा.")} · {day.split("-").reverse().join("/")}</p>
      </div>
      <BranchPicker
        base={await adminHref("/daily-stock")}
        current={current ? Number(current.id) : null}
        branches={branches.map((b) => ({ id: Number(b.id), name: shortBranch(b.name), filled: Number(b.filled) }))}
      />
      {current && sheet
        ? <StockEditor key={current.id} branchId={Number(current.id)} {...sheet} />
        : <p className="rounded-2xl bg-white p-8 text-center font-semibold text-[#7A8794] shadow-sm ring-1 ring-[#172B3A]/8">{branches.length ? tr("वर शाखा निवडा. तिचा आजचा स्टॉक इथे उघडेल.") : tr("चालू शाखा नाही.")}</p>}
    </div>
  );
}
