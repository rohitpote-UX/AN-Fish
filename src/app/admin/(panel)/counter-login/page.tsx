import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2";
import { getTr } from "@/lib/adminLang";
import { db } from "@/lib/db";
import { adminHref, requireSession } from "@/lib/adminAuth";
import { shortBranch } from "@/lib/branchName";
import { CounterPanel } from "../branches/[id]/CounterPanel";

/** Branch manager: create and manage the counter (billing) logins of their own branch. Head office does this on the branch page. */
export default async function CounterLoginPage() {
  const tr = await getTr();
  const s = await requireSession();
  if (s.role !== "branch_admin" || !s.branchId) redirect(await adminHref("/branches"));
  const [b] = await db().query<RowDataPacket[]>("SELECT name FROM branches WHERE id=?", [s.branchId]);
  const [cr] = await db().query<RowDataPacket[]>("SELECT id, login_id, is_active FROM users WHERE branch_id=? AND role='counter' ORDER BY id", [s.branchId]);
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">{tr("काउंटर लॉगिन")}</h1>
        <p className="text-sm text-[#7A8794]">{tr(shortBranch(b[0]?.name))}</p>
      </div>
      <CounterPanel branchId={s.branchId} counters={cr.map((c) => ({ id: c.id, login: c.login_id, active: !!c.is_active }))} />
    </div>
  );
}
