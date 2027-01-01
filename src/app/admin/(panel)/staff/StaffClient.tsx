"use client";

import { useTr } from "@/components/admin/Lang";
import { ToastOn } from "@/components/admin/toast";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, CheckCircle2, Loader2, MessageCircle, Pencil, Plus, Trash2, UserMinus, UserPlus, Wallet, X } from "lucide-react";
import { KIND_LABEL, MODE_LABEL, slipText, waLink, type Kind } from "@/lib/staffSlip";
import { createStaffAction, deleteStaffPaymentAction, markAllPresentAction, markAttendanceAction, payStaffAction, toggleStaffAction, updateStaffAction, type StState } from "./actions";

const inp = "h-12 w-full rounded-xl border border-[#172B3A]/12 bg-white px-3.5 text-base outline-none focus:border-[#0EA5A0] focus:ring-4 focus:ring-[#0EA5A0]/15";
const l = "mb-1.5 block text-xs font-semibold text-[#7A8794]";
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const Msg = ({ st }: { st: StState }) => <><ToastOn st={st} />{st.ok && <span className="text-sm font-bold text-[#16A36A]">{st.ok}</span>}{st.error && <span role="alert" className="text-sm font-bold text-[#DC5252]">{st.error}</span>}</>;

const COLORS = ["#0EA5A0", "#3B82C4", "#E9A23B", "#8B5CF6", "#DC5252", "#16A36A", "#0F766E", "#C2410C"];
export function Avatar({ id, name, size = 44 }: { id: number; name: string; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
  return <span className="grid shrink-0 place-items-center rounded-full font-extrabold text-white" style={{ width: size, height: size, background: COLORS[id % COLORS.length], fontSize: size * 0.38 }}>{initials || "?"}</span>;
}

/** A centred dialog used by the staff screens. */
function Modal({ title, onClose, children, wide = false }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 px-3 pb-[calc(0.75rem+var(--sab))] pt-[calc(0.75rem+var(--sat))]" onClick={onClose}>
      <div className={`max-h-[calc(94dvh-var(--sat)-var(--sab))] w-full overflow-y-auto rounded-[26px] bg-white p-5 shadow-2xl sm:p-6 ${wide ? "max-w-2xl" : "max-w-lg"}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#172B3A]/8 pb-4">
          <div className="min-w-0 flex-1">{title}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#F3F1EC] hover:bg-[#E8E4DC]"><X className="size-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ new staff */
export function AddStaffButton({ branchId, branches }: { branchId: number; branches?: { id: number; name: string }[] }) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  const [st, action, pending] = useActionState<StState, FormData>(async (p, f) => { const r = await createStaffAction(p, f); if (r.ok) { ref.current?.reset(); setOpen(false); } return r; }, {});
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[#0EA5A0] px-4 font-extrabold text-white shadow-lg shadow-[#0EA5A0]/25 hover:bg-[#071D2B] sm:px-5"><UserPlus className="size-5" /> <span>{tr("नवीन")}<span className="hidden sm:inline">{" "}{tr("कर्मचारी")}</span></span></button>
      {open && (
        <Modal title={<h2 className="text-xl font-extrabold">{tr("नवीन कर्मचारी जोडा")}</h2>} onClose={() => setOpen(false)}>
          <form ref={ref} action={action} className="grid gap-3 sm:grid-cols-2">
            {branches ? <label className="block sm:col-span-2"><span className={l}>{tr("शाखा")}</span><select name="branchId" defaultValue={branchId} className={inp}>{branches.map((b) => <option key={b.id} value={b.id}>{tr(b.name)}</option>)}</select></label> : <input type="hidden" name="branchId" value={branchId} />}
            <label className="block sm:col-span-2"><span className={l}>{tr("नाव")}</span><input name="name" required autoFocus className={inp} placeholder={tr("पूर्ण नाव")} /></label>
            <label className="block"><span className={l}>{tr("मोबाईल (WhatsApp)")}</span><input name="phone" inputMode="tel" className={inp} placeholder={tr("10 अंकी")} /></label>
            <label className="block"><span className={l}>{tr("काम")}</span><input name="title" list="staff-titles" className={inp} placeholder={tr("कटर / विक्रेता")} /></label>
            <datalist id="staff-titles"><option value="कटर" /><option value="विक्रेता" /><option value="मदतनीस" /><option value="कॅशियर" /><option value="डिलिव्हरी" /></datalist>
            <label className="block"><span className={l}>{tr("मासिक पगार (₹)")}</span><input name="salary" type="number" min="0" step="0.01" className={inp} /></label>
            <label className="block"><span className={l}>{tr("रुजू झाल्याची तारीख")}</span><input name="joined" type="date" className={inp} /></label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><button disabled={pending} className="flex h-12 items-center gap-2 rounded-xl bg-[#16A36A] px-6 font-extrabold text-white hover:brightness-110">{pending && <Loader2 className="size-4 animate-spin" />}{" "}{tr("कर्मचारी जोडा")}</button><Msg st={st} /></div>
          </form>
        </Modal>
      )}
    </>
  );
}
/** kept for older imports */
export const NewStaffForm = AddStaffButton;

/* ------------------------------------------------------------------ attendance */
const OPTS = [["present", "हजर", "bg-[#16A36A] text-white"], ["half", "अर्धा", "bg-amber-400 text-[#071D2B]"], ["absent", "गैरहजर", "bg-[#DC5252] text-white"], ["leave", "रजा", "bg-sky-500 text-white"]] as const;

export function AttendanceButtons({ staffId, day, current }: { staffId: number; day: string; current: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [cur, setCur] = useState(current);
  const tr = useTr();
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {OPTS.map(([k, label, on]) => (
        <button key={k} disabled={pending} onClick={() => { setCur(k); start(async () => { await markAttendanceAction(staffId, day, k); router.refresh(); }); }}
          className={`!min-h-0 h-10 rounded-xl px-2 text-sm font-bold transition ${cur === k ? `${on} shadow-sm` : "bg-[#172B3A]/5 text-[#172B3A]/65 hover:bg-[#172B3A]/10"}`}>{tr(label)}</button>
      ))}
    </div>
  );
}

export function MarkAllPresent({ branchId, day, pending: left }: { branchId: number; day: string; pending: number }) {
  const tr = useTr();
  const router = useRouter();
  const [busy, start] = useTransition();
  if (left === 0) return <span className="flex items-center gap-1.5 rounded-full bg-[#16A36A]/10 px-3 py-1.5 text-sm font-bold text-[#16A36A]"><CheckCheck className="size-4" />{" "}{tr("सर्वांची हजेरी झाली")}</span>;
  return (
    <button disabled={busy} onClick={() => start(async () => { await markAllPresentAction(branchId, day); router.refresh(); })}
      className="flex !min-h-0 h-10 items-center gap-2 rounded-xl bg-[#16A36A] px-4 text-sm font-extrabold text-white hover:brightness-110 disabled:opacity-60">
      {busy ? <Loader2 className="size-4 animate-spin" /> : <CheckCheck className="size-4" />}{" "}{tr("उरलेल्या")}{" "}{left}{" "}{tr("जणांना हजर")}
    </button>
  );
}

/* ------------------------------------------------------------------ edit / remove */
export function EditStaff({ id, name, phone, title, salary, joined, active }: { id: number; name: string; phone: string; title: string; salary: number; joined: string; active: boolean }) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const [st, action, pending] = useActionState<StState, FormData>(async (p, f) => { const r = await updateStaffAction(id, p, f); if (r.ok) setOpen(false); return r; }, {});
  return (
    <>
      <div className="flex gap-1">
        <button onClick={() => setOpen(true)} aria-label={tr("माहिती बदला")} title={tr("माहिती बदला")} className="grid size-9 !min-h-0 place-items-center rounded-lg text-[#172B3A]/55 hover:bg-[#172B3A]/6 hover:text-[#172B3A]"><Pencil className="size-4" /></button>
        <form action={toggleStaffAction.bind(null, id)} onSubmit={(e) => { if (active && !window.confirm(tr("{0} यांना कामावरून काढायचे? त्यांचे जुने खाते तसेच राहील.", name))) e.preventDefault(); }}>
          <button aria-label={active ? tr("कामावरून काढा") : tr("पुन्हा सुरू")} title={active ? tr("कामावरून काढा") : tr("पुन्हा सुरू")} className={`grid !min-h-0 place-items-center rounded-lg ${active ? "size-9 text-[#172B3A]/55 hover:bg-[#DC5252]/10 hover:text-[#DC5252]" : "h-9 px-3 text-sm font-bold text-[#0B7F7B] ring-1 ring-[#0EA5A0]/40 hover:bg-[#0EA5A0]/8"}`}>{active ? <UserMinus className="size-4" /> : tr("पुन्हा सुरू करा")}</button>
        </form>
      </div>
      {open && (
        <Modal title={<h2 className="text-xl font-extrabold">{tr("माहिती बदला ·")}{" "}{name}</h2>} onClose={() => setOpen(false)}>
          <form action={action} className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2"><span className={l}>{tr("नाव")}</span><input name="name" defaultValue={name} required className={inp} /></label>
            <label className="block"><span className={l}>{tr("मोबाईल")}</span><input name="phone" defaultValue={phone} className={inp} /></label>
            <label className="block"><span className={l}>{tr("काम")}</span><input name="title" defaultValue={title} className={inp} /></label>
            <label className="block"><span className={l}>{tr("मासिक पगार (₹)")}</span><input name="salary" type="number" min="0" step="0.01" defaultValue={salary} className={inp} /></label>
            <label className="block"><span className={l}>{tr("रुजू तारीख")}</span><input name="joined" type="date" defaultValue={joined} className={inp} /></label>
            <div className="flex items-center gap-3 sm:col-span-2"><button disabled={pending} className="h-12 rounded-xl bg-[#071D2B] px-6 font-extrabold text-white hover:bg-[#0EA5A0]">{tr("सेव्ह करा")}</button><Msg st={st} /></div>
          </form>
        </Modal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ pay salary / advance / bonus */

export function PayStaff({ staffId, name, phone, branch, month, today, earned, settled, advanceOut, initialKind = "salary", label, variant = "primary" }: {
  staffId: number; name: string; phone?: string | null; branch: string; month: string; today: string;
  earned: number; settled: number; advanceOut: number; initialKind?: Kind; label?: string; variant?: "primary" | "soft";
}) {
  const tr = useTr();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>(initialKind);
  const due = Math.max(0, Math.round(earned - settled));
  const defRecover = Math.min(advanceOut, due);
  const [recover, setRecover] = useState(String(defRecover || ""));
  const [amount, setAmount] = useState(String(kind === "salary" ? Math.max(0, due - defRecover) || "" : ""));
  const [mode, setMode] = useState<keyof typeof MODE_LABEL>("cash");
  const [day, setDay] = useState(today);
  const [forMonth, setForMonth] = useState(month);
  const [done, setDone] = useState<{ text: string; amount: number } | null>(null);
  const [st, action, pending] = useActionState<StState, FormData>(async (p, f) => {
    const r = await payStaffAction(staffId, p, f);
    if (r.ok) {
      const amt = Number(amount) || 0, rec = kind === "salary" ? Number(recover) || 0 : 0;
      setDone({ amount: amt, text: slipText({ name, kind, amount: amt, recovered: rec, forMonth: kind === "salary" ? forMonth : null, day, mode, branch, advanceLeft: advanceOut + (kind === "advance" ? amt : 0) - rec }) });
      router.refresh();
    }
    return r;
  }, {});
  const openAs = (k: Kind) => { setKind(k); setDone(null); setAmount(k === "salary" ? String(Math.max(0, due - defRecover) || "") : ""); setRecover(String(defRecover || "")); setOpen(true); };
  const switchKind = (k: Kind) => { setKind(k); setAmount(k === "salary" ? String(Math.max(0, due - (Number(recover) || 0)) || "") : ""); };
  const amt = Number(amount) || 0, rec = Number(recover) || 0;
  const seg = (on: boolean) => `!min-h-0 h-12 rounded-xl text-base font-extrabold ring-1 transition ${on ? "bg-[#0EA5A0]/10 text-[#0B7F7B] ring-2 ring-[#0B7F7B]" : "bg-white text-[#172B3A]/70 ring-[#172B3A]/12 hover:ring-[#0EA5A0]"}`;
  const box = (t: string, v: string, cls = "") => <div className="rounded-2xl bg-[#F3F1EC] px-2 py-3 text-center"><p className="text-xs font-bold text-[#172B3A]/60">{t}</p><p className={`text-lg font-extrabold tabular-nums ${cls}`}>{v}</p></div>;
  const wa = done && phone ? waLink(phone, done.text) : null;

  return (
    <>
      <button type="button" onClick={() => openAs(initialKind)}
        className={variant === "primary"
          ? "flex !min-h-0 h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#16A36A] px-4 text-sm font-extrabold text-white hover:brightness-110"
          : "flex !min-h-0 h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 text-sm font-extrabold text-amber-800 ring-1 ring-amber-300 hover:bg-amber-100"}>
        {variant === "primary" ? <Wallet className="size-4" /> : <Plus className="size-4" />} {label ?? tr("{0} द्या", KIND_LABEL[initialKind])}
      </button>
      {open && (
        <Modal onClose={() => setOpen(false)} title={<div className="flex items-center gap-3"><Avatar id={staffId} name={name} /><div className="min-w-0"><p className="truncate text-xl font-extrabold">{name}</p><p className="text-sm font-semibold text-[#7A8794]">{done ? tr("नोंद झाली") : tr("{0} द्या", KIND_LABEL[kind])}</p></div></div>}>
          {done ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto size-16 text-[#16A36A]" />
              <p className="text-2xl font-extrabold">{inr(done.amount)} {tr(KIND_LABEL[kind])}{" "}{tr("नोंदवला")}</p>
              <p className="text-sm text-[#7A8794]">{tr("हा खर्च आजच्या «खर्च» आणि «रोख बंद करणे» मध्ये आपोआप जोडला आहे.")}</p>
              <pre className="whitespace-pre-wrap rounded-2xl bg-[#F5F7FA] p-4 text-left font-sans text-sm text-[#172B3A]/80">{done.text}</pre>
              <div className="grid gap-2 sm:grid-cols-2">
                {wa ? <a href={wa} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] font-extrabold text-white hover:brightness-105"><MessageCircle className="size-5" />{" "}{tr("WhatsApp वर स्लिप पाठवा")}</a>
                  : <p className="flex h-12 items-center justify-center rounded-xl bg-[#F5F7FA] text-sm font-bold text-[#7A8794]">{tr("स्लिपसाठी मोबाईल नंबर जोडा")}</p>}
                <button onClick={() => setOpen(false)} className="h-12 rounded-xl bg-[#071D2B] font-extrabold text-white hover:bg-[#0EA5A0]">{tr("पूर्ण झाले")}</button>
              </div>
            </div>
          ) : (
            <form action={action} className="space-y-4">
              <input type="hidden" name="kind" value={kind} /><input type="hidden" name="mode" value={mode} />
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={() => switchKind("salary")} className={seg(kind === "salary")}>{tr("पगार")}</button>
                <button type="button" onClick={() => switchKind("advance")} className={seg(kind === "advance")}>{tr("उचल")}</button>
                <button type="button" onClick={() => switchKind("bonus")} className={seg(kind === "bonus")}>{tr("बोनस")}</button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {box(tr("कमावलेला (अंदाजे)"), inr(earned))}
                {box(tr("आधी दिलेला पगार"), inr(settled), "text-[#16A36A]")}
                {box(tr("उचल बाकी"), inr(advanceOut), advanceOut > 0 ? "text-[#DC5252]" : "")}
              </div>

              {kind === "salary" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block"><span className={l}>{tr("कोणत्या महिन्याचा पगार")}</span><input name="forMonth" type="month" value={forMonth} max={month} onChange={(e) => setForMonth(e.target.value)} className={inp} /></label>
                  <label className="block">
                    <span className={l}>{tr("उचल कपात (₹)")}{" "}{advanceOut > 0 && <button type="button" onClick={() => { const r = Math.min(advanceOut, due); setRecover(String(r)); setAmount(String(Math.max(0, due - r))); }} className="!min-h-0 ml-1 text-[#0B7F7B] underline">{tr("पूर्ण कपात")}</button>}</span>
                    <input name="recovered" type="number" min="0" step="0.01" max={advanceOut} value={recover} disabled={advanceOut <= 0} placeholder="0"
                      onChange={(e) => { setRecover(e.target.value); setAmount(String(Math.max(0, due - (Number(e.target.value) || 0)))); }} className={inp + " disabled:bg-[#F5F7FA]"} />
                  </label>
                </div>
              )}

              <div>
                <span className={l}>{kind === "salary" ? tr("हातात द्यायची रक्कम (₹)") : tr("रक्कम (₹)")}</span>
                <input name="amount" type="number" min="0" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0"
                  className="h-16 w-full rounded-2xl border border-[#172B3A]/12 bg-white px-5 text-3xl font-extrabold tabular-nums outline-none focus:border-[#0EA5A0] focus:ring-4 focus:ring-[#0EA5A0]/15" />
                {kind !== "salary" && (
                  <div className="mt-2 flex flex-wrap gap-2">{[500, 1000, 2000, 5000].map((v) => <button key={v} type="button" onClick={() => setAmount(String(v))} className="!min-h-0 h-9 rounded-full bg-[#0EA5A0]/10 px-4 text-sm font-extrabold text-[#0B7F7B] hover:bg-[#0EA5A0]/20">₹{v.toLocaleString("en-IN")}</button>)}</div>
                )}
                {kind === "salary" && rec > 0 && <p className="mt-2 text-sm font-semibold text-[#7A8794]">{tr("एकूण पगार")}{" "}{inr(amt + rec)}{" "}{tr("= हातात")}{" "}{inr(amt)}{" "}{tr("+ उचल कपात")}{" "}{inr(rec)}</p>}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(MODE_LABEL) as (keyof typeof MODE_LABEL)[]).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={seg(mode === m)}>{tr(MODE_LABEL[m])}</button>)}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block"><span className={l}>{tr("तारीख")}</span><input name="day" type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} required className={inp} /></label>
                <label className="block"><span className={l}>{tr("टीप (ऐच्छिक)")}</span><input name="note" maxLength={200} className={inp} placeholder={tr("उदा. घरखर्च")} /></label>
              </div>
              {st.error && <p role="alert" className="rounded-xl bg-[#DC5252]/10 px-3 py-2 text-sm font-bold text-[#DC5252]">{st.error}</p>}
              <button disabled={pending || (amt <= 0 && !(kind === "salary" && rec > 0))} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-[#16A36A] text-xl font-extrabold text-white shadow-lg shadow-[#16A36A]/25 hover:brightness-110 disabled:opacity-50">
                {pending && <Loader2 className="size-5 animate-spin" />} {inr(amt)} {tr(KIND_LABEL[kind])}{" "}{tr("द्या")}
              </button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}

export function DeletePayment({ id }: { id: number }) {
  const tr = useTr();
  return (
    <form action={deleteStaffPaymentAction.bind(null, id)} onSubmit={(e) => { if (!window.confirm(tr("ही नोंद रद्द करायची? जोडलेला खर्चही रद्द होईल."))) e.preventDefault(); }}>
      <button aria-label="Delete" className="grid size-9 !min-h-0 place-items-center rounded-lg text-[#DC5252]/70 hover:bg-[#DC5252]/10 hover:text-[#DC5252]"><Trash2 className="size-4" /></button>
    </form>
  );
}

export function SlipButton({ phone, text }: { phone: string | null; text: string }) {
  const tr = useTr();
  const href = phone ? waLink(phone, text) : null;
  if (!href) return null;
  return <a href={href} target="_blank" rel="noreferrer" aria-label={tr("WhatsApp स्लिप")} title={tr("WhatsApp वर स्लिप पाठवा")} className="grid size-9 !min-h-0 place-items-center rounded-lg text-[#25D366] hover:bg-[#25D366]/10"><MessageCircle className="size-4" /></a>;
}
