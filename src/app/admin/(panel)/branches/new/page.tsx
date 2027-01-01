import { getTr } from "@/lib/adminLang";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { adminHref, requireAbnexa } from "@/lib/adminAuth";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { BRANCHES_LIST } from "@/data/branches";
import { shortBranch } from "@/lib/branchName";
import { NewBranchForm } from "./NewBranchForm";

export default async function NewBranchPage() {
  const tr = await getTr();
  await requireAbnexa();
  // stores on the website that do not have an admin branch yet
  const [rows] = await db().query<RowDataPacket[]>("SELECT slug FROM branches");
  const used = new Set(rows.map((r) => String(r.slug)));
  const websiteBranches = BRANCHES_LIST.filter((b) => b.type !== "port" && !used.has(b.slug)).map((b) => ({ slug: b.slug, name: shortBranch(b.nameMr) }));
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={await adminHref("/")} className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#0EA5A0]">
        <ArrowLeft className="size-4" />{" "}{tr("सर्व शाखा")}
      </Link>
      <h1 className="mb-6 text-2xl font-extrabold">{tr("नवीन शाखा")}</h1>
      <NewBranchForm websiteBranches={websiteBranches} />
    </div>
  );
}
