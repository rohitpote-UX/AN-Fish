import { getTr } from "@/lib/adminLang";
import Link from "next/link";
import { Check, ChevronRight, PackageCheck, IndianRupee, ShoppingCart, Banknote } from "lucide-react";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { adminHref, todayIST } from "@/lib/adminAuth";

/** «आजची कामे»: the branch manager's four daily steps with live ✓ and a progress bar. */
export async function TodayTasks({ branchId }: { branchId: number }) {
  const tr = await getTr();
  const day = todayIST();
  const [[st]] = (await db().query<RowDataPacket[]>(
    `SELECT SUM(opening_kg+added_kg+transfer_kg>0) AS stocked, SUM(price_per_kg>0) AS priced FROM stock_days WHERE branch_id=? AND day=?`, [branchId, day])) as unknown as [RowDataPacket[]];
  const [[bl]] = (await db().query<RowDataPacket[]>("SELECT COUNT(*) n FROM bills WHERE branch_id=? AND bill_day=? AND is_void=0", [branchId, day])) as unknown as [RowDataPacket[]];
  let closed = false;
  try { const [[c]] = (await db().query<RowDataPacket[]>("SELECT COUNT(*) n FROM cash_closings WHERE branch_id=? AND day=?", [branchId, day])) as unknown as [RowDataPacket[]]; closed = Number(c?.n) > 0; } catch { /* ignore */ }
  const [home, pos, cash] = await Promise.all([adminHref("/"), adminHref("/pos"), adminHref("/cash-closing")]);
  const steps = [
    { done: Number(st?.stocked ?? 0) > 0, title: tr("सुरुवातीचा स्टॉक भरा"), sub: Number(st?.stocked ?? 0) > 0 ? tr("{0} माशांचा स्टॉक भरला", st.stocked) : tr("कालची शिल्लक / आजची आवक"), href: `${home}#stock`, Icon: PackageCheck },
    { done: Number(st?.priced ?? 0) > 0, title: tr("आजचे भाव ठरवा"), sub: Number(st?.priced ?? 0) > 0 ? tr("{0} माशांचे भाव", st.priced) : tr("₹/kg प्रत्येक माशाचा"), href: `${home}#stock`, Icon: IndianRupee },
    { done: Number(bl?.n ?? 0) > 0, title: tr("बिलिंग सुरू करा"), sub: Number(bl?.n ?? 0) > 0 ? tr("आज {0} बिले", bl.n) : tr("काउंटरवर पहिले बिल"), href: pos, Icon: ShoppingCart },
    { done: closed, title: tr("संध्याकाळी रोख बंद करा"), sub: closed ? tr("आजचा हिशोब बंद") : tr("रोख मोजा व दिवस बंद करा"), href: cash, Icon: Banknote },
  ];
  const n = steps.filter((x) => x.done).length;
  const next = steps.findIndex((x) => !x.done);
  return (
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#071D2B] to-[#0B3A4A] p-5 text-white shadow-lg sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5EEAD4]">{tr("आजची कामे")}</p>
          <h2 className="mt-0.5 text-xl font-extrabold">{n === 4 ? tr("आजचे सगळे काम पूर्ण 🎉") : tr("{0}/4 पूर्ण", n)}</h2>
        </div>
        <span className="grid size-14 shrink-0 place-items-center rounded-full text-lg font-extrabold" style={{ background: `conic-gradient(#5EEAD4 ${n * 25}%, rgba(255,255,255,.12) 0)` }}>
          <span className="grid size-11 place-items-center rounded-full bg-[#071D2B] text-sm">{n * 25}%</span>
        </span>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#0EA5A0] to-[#5EEAD4] transition-all duration-700" style={{ width: `${n * 25}%` }} /></div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((x, i) => (
          <li key={x.title}>
            <Link href={x.href} className={`group flex !min-h-0 items-center gap-3 rounded-2xl p-3 transition ${i === next ? "bg-white text-[#172B3A] shadow-md" : x.done ? "bg-white/8" : "bg-white/5 hover:bg-white/10"}`}>
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${x.done ? "bg-[#16A36A] text-white" : i === next ? "bg-[#0EA5A0] text-white" : "bg-white/10 text-white/70"}`}>
                {x.done ? <Check className="size-5" strokeWidth={3} /> : <x.Icon className="size-5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm font-bold ${x.done ? "text-white/70 line-through decoration-white/40" : ""}`}>{tr(x.title)}</span>
                <span className={`block truncate text-xs ${i === next ? "text-[#7A8794]" : "text-white/55"}`}>{tr(x.sub)}</span>
              </span>
              {i === next && <ChevronRight className="size-5 shrink-0 text-[#0EA5A0] transition group-hover:translate-x-0.5" />}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
