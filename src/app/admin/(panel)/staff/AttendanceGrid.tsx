"use client";

import { useAdminLang, useTr } from "@/components/admin/Lang";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eraser } from "lucide-react";
import { clearAttendanceAction, markAttendanceAction } from "./actions";
import { Avatar } from "./StaffClient";

type Status = "present" | "half" | "absent" | "leave";
const S: Record<Status, { mark: string; label: string; cell: string; dot: string }> = {
  present: { mark: "✓", label: "हजर", cell: "bg-[#16A36A] text-white", dot: "bg-[#16A36A]" },
  half: { mark: "½", label: "अर्धा", cell: "bg-[#F5B83D] text-[#3B2A05]", dot: "bg-[#F5B83D]" },
  absent: { mark: "✗", label: "गैरहजर", cell: "bg-[#DC5252] text-white", dot: "bg-[#DC5252]" },
  leave: { mark: "र", label: "रजा", cell: "bg-[#3BA4DB] text-white", dot: "bg-[#3BA4DB]" },
};
const ORDER: Status[] = ["present", "half", "absent", "leave"];
const WEEK = ["र", "सो", "मं", "बु", "गु", "शु", "श"]; // रविवार … शनिवार
const WEEK_EN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export type GridStaff = { id: number; name: string; job: string | null; salary: number };

/**
 * Month register: one row per staff member, one box per day. Tap a box to choose हजर / अर्धा / गैरहजर / रजा
 * (or clear it). Future days are locked. Totals and the salary earned so far sit at the end of each row.
 */
export function AttendanceGrid({ month, today, staff, marks }: { month: string; today: string; staff: GridStaff[]; marks: Record<number, Record<string, Status>> }) {
  const tr = useTr();
  const lang = useAdminLang();
  const mark = (k: Status) => (k === "leave" && lang === "en" ? "L" : S[k].mark);
  const router = useRouter();
  const [, start] = useTransition();
  const [data, setData] = useState(marks);
  const [pick, setPick] = useState<{ id: number; day: string; x: number; y: number } | null>(null);
  useEffect(() => {
    if (!pick) return;
    const close = () => setPick(null);
    window.addEventListener("scroll", close, true);
    return () => window.removeEventListener("scroll", close, true);
  }, [pick]);

  const [y, m] = month.split("-").map(Number);
  const nDays = new Date(y, m, 0).getDate();
  const days = Array.from({ length: nDays }, (_, i) => {
    const d = `${month}-${String(i + 1).padStart(2, "0")}`;
    return { d, n: i + 1, wd: new Date(y, m - 1, i + 1).getDay() };
  });

  const set = (id: number, day: string, st: Status | null) => {
    setData((prev) => {
      const row = { ...(prev[id] ?? {}) };
      if (st) row[day] = st; else delete row[day];
      return { ...prev, [id]: row };
    });
    setPick(null);
    start(async () => { if (st) await markAttendanceAction(id, day, st); else await clearAttendanceAction(id, day); router.refresh(); });
  };

  if (staff.length === 0) return <p className="py-10 text-center text-[#7A8794]">{tr("अजून कर्मचारी नाहीत.")}</p>;

  return (
    <div>
      {/* legend */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-[#172B3A]/75">
        {ORDER.map((k) => <span key={k} className="flex items-center gap-1.5"><span className={`grid size-6 place-items-center rounded-md text-xs font-extrabold ${S[k].cell}`}>{mark(k)}</span>{tr(S[k].label)}</span>)}
        <span className="flex items-center gap-1.5"><span className="size-6 rounded-md border-2 border-dashed border-[#172B3A]/20" />{tr("नोंद नाही")}</span>
        <span className="text-xs text-[#7A8794]">{tr("· कोणत्याही चौकोनावर टॅप करून हजेरी बदला")}</span>
      </div>

      <div className="overflow-x-auto rounded-2xl ring-1 ring-[#172B3A]/8">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="bg-[#F5F7FA]">
              <th className="sticky left-0 z-10 min-w-[150px] bg-[#F5F7FA] px-3 py-2 text-left text-xs font-semibold text-[#7A8794]">{tr("कर्मचारी")}</th>
              {days.map(({ d, n, wd }) => (
                <th key={d} className={`px-0 py-1.5 text-center min-w-11 md:min-w-0 ${d === today ? "bg-[#0EA5A0]/15" : wd === 0 ? "bg-[#DC5252]/6" : ""}`}>
                  <span className={`block text-[10px] font-bold ${wd === 0 ? "text-[#DC5252]" : "text-[#7A8794]"}`}>{(lang === "en" ? WEEK_EN : WEEK)[wd]}</span>
                  <span className={`block text-xs font-extrabold ${d === today ? "text-[#0B7F7B]" : ""}`}>{n}</span>
                </th>
              ))}
              <th className="pl-3 pr-1 text-center text-[11px] font-bold text-[#16A36A]">{tr("हजर")}</th>
              <th className="px-1 text-center text-[11px] font-bold text-amber-700">{tr("अर्धा")}</th>
              <th className="px-1 text-center text-[11px] font-bold text-[#DC5252]">{tr("गैर")}</th>
              <th className="px-1 text-center text-[11px] font-bold text-sky-700">{tr("रजा")}</th>
              <th className="px-3 text-right text-[11px] font-bold text-[#7A8794]">{tr("कमावलेला")}</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((p) => {
              const row = data[p.id] ?? {};
              const c = (k: Status) => Object.values(row).filter((v) => v === k).length;
              const earned = (p.salary / nDays) * (c("present") + c("half") * 0.5);
              return (
                <tr key={p.id} className="group">
                  <td className="sticky left-0 z-10 border-t border-[#172B3A]/6 bg-white px-3 py-2 group-hover:bg-[#F7F9FA]">
                    <div className="flex items-center gap-2">
                      <Avatar id={p.id} name={p.name} size={30} />
                      <div className="min-w-0"><p className="truncate text-sm font-extrabold leading-tight">{tr(p.name)}</p><p className="truncate text-[11px] text-[#7A8794]">{tr(p.job ?? "—")}</p></div>
                    </div>
                  </td>
                  {days.map(({ d, wd }) => {
                    const st = row[d];
                    const future = d > today;
                    return (
                      <td key={d} className={`border-t border-[#172B3A]/6 px-[1px] py-1.5 text-center ${d === today ? "bg-[#0EA5A0]/8" : wd === 0 ? "bg-[#DC5252]/4" : "group-hover:bg-[#F7F9FA]"}`}>
                        <button
                          type="button" disabled={future} aria-label={`${p.name} ${d} ${tr(st ? S[st].label : "नोंद नाही")}`}
                          onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); setPick({ id: p.id, day: d, x: r.left + r.width / 2, y: r.bottom }); }}
                          className={`mx-auto grid !min-h-0 size-10 place-items-center rounded-lg text-sm md:size-[22px] md:rounded-[5px] md:text-[11px] font-extrabold transition hover:scale-110 ${st ? S[st].cell : future ? "bg-[#172B3A]/[0.03] text-transparent" : "border-2 border-dashed border-[#172B3A]/15 hover:border-[#0EA5A0]"} ${pick?.id === p.id && pick.day === d ? "ring-2 ring-[#071D2B] ring-offset-1" : ""}`}
                        >{st ? mark(st) : ""}</button>
                      </td>
                    );
                  })}
                  <td className="border-t border-[#172B3A]/6 pl-3 pr-1 text-center font-extrabold tabular-nums text-[#16A36A]">{c("present")}</td>
                  <td className="border-t border-[#172B3A]/6 px-1 text-center font-bold tabular-nums text-amber-700">{c("half")}</td>
                  <td className="border-t border-[#172B3A]/6 px-1 text-center font-bold tabular-nums text-[#DC5252]">{c("absent")}</td>
                  <td className="border-t border-[#172B3A]/6 px-1 text-center font-bold tabular-nums text-sky-700">{c("leave")}</td>
                  <td className="border-t border-[#172B3A]/6 px-3 text-right font-extrabold tabular-nums">{p.salary > 0 ? `₹${Math.round(earned).toLocaleString("en-IN")}` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pick && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setPick(null)} />
          <div className="fixed z-[61] w-[220px] -translate-x-1/2 rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-[#172B3A]/10"
            style={{ left: Math.min(Math.max(pick.x, 120), (typeof window !== "undefined" ? window.innerWidth : 1000) - 120), top: pick.y + 6 }}>
            <p className="px-2 pb-1.5 pt-1 text-xs font-semibold text-[#7A8794]">{pick.day.split("-").reverse().join("/")}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {ORDER.map((k) => (
                <button key={k} onClick={() => set(pick.id, pick.day, k)} className={`flex !min-h-0 h-10 items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold ${S[k].cell} ${data[pick.id]?.[pick.day] === k ? "ring-2 ring-[#071D2B] ring-offset-1" : ""}`}>
                  <span>{mark(k)}</span>{tr(S[k].label)}
                </button>
              ))}
            </div>
            {data[pick.id]?.[pick.day] && (
              <button onClick={() => set(pick.id, pick.day, null)} className="mt-1.5 flex !min-h-0 h-9 w-full items-center justify-center gap-1.5 rounded-xl text-sm font-bold text-[#7A8794] hover:bg-[#172B3A]/5"><Eraser className="size-4" />{" "}{tr("नोंद काढा")}</button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
