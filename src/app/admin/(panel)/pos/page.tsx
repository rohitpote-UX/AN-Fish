import { getTr } from "@/lib/adminLang";
import { redirect } from "next/navigation";
import { shortBranch } from "@/lib/branchName";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { adminHref, requireAnySession, todayIST } from "@/lib/adminAuth";
import { loadBills, loadPosFish, sampleBill } from "@/lib/pos";
import { PrinterSetup } from "./PrinterSetup";
import { optsFrom } from "@/lib/billRender";
import { getBranchSettings } from "@/lib/branchSettings";
import { PosTerminal } from "./PosTerminal";

export default async function PosPage() {
  const tr = await getTr();
  const s = await requireAnySession();
  // Billing belongs to a single store: counter and branch-admin logins only.
  if ((s.role !== "counter" && s.role !== "branch_admin") || !s.branchId) redirect(await adminHref("/"));
  const [b] = await db().query<RowDataPacket[]>("SELECT id, slug, name, address, whatsapp FROM branches WHERE id=?", [s.branchId]);
  const [fish, settings, bills] = await Promise.all([loadPosFish(s.branchId), getBranchSettings(s.branchId), loadBills(s.branchId, todayIST())]);
  // Empty-state helpers: branch managers get a link to fill today's stock; cashiers get the branch number to call.
  // The branches table only stores a `whatsapp` number, so that doubles as the manager's phone.
  const digits = String(b[0]?.whatsapp ?? "").replace(/\D/g, "");
  const managerTel = digits.length === 10 ? `+91${digits}` : digits.length === 12 && digits.startsWith("91") ? `+${digits}` : digits.length >= 10 ? digits : null;
  const stockHref = s.role === "branch_admin" ? await adminHref("/") : null;
  return (
    <div className="mx-auto max-w-[1500px] space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
        <h1 className="text-2xl font-extrabold">{tr("बिलिंग (काउंटर)")}</h1>
        <p className="text-sm text-[#7A8794]">{tr(shortBranch(b[0]?.name))}{" "}{tr("· मासा निवडा → वजन टाका → बिल बनवा → प्रिंट करा → पैसे घ्या (रोख / UPI)")}</p>
        </div>
        {b[0] && <PrinterSetup compact sample={sampleBill({ id: b[0].id, slug: b[0].slug, name: String(b[0].name), address: b[0].address, whatsapp: b[0].whatsapp })} opts={optsFrom(settings)} />}
      </div>
      <PosTerminal fish={fish} settings={settings} unpaid={bills.filter((x) => !x.paid && !x.isVoid)} managerTel={managerTel} stockHref={stockHref} />
    </div>
  );
}
