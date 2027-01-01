"use client";

import { useTr } from "@/components/admin/Lang";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createAccountAction, createVoucherAction, deleteVoucherAction } from "./actions";

type Acc = { code: string; name: string; grp: string };
type Ln = { key: number; account: string; debit: string; credit: string };
type Kind = "opening" | "contra" | "capital" | "drawings" | "payment" | "receipt" | "journal";
let k = 1;
const GRP_MR: Record<string, string> = { asset: "मालमत्ता", liability: "देणी", equity: "भांडवल", income: "उत्पन्न", expense: "खर्च" };

/** Ready-made voucher templates: the cashier / owner only types amounts. */
const TEMPLATES: { kind: Kind; label: string; help: string; lines: (cash: string) => { account: string; side: "dr" | "cr" }[] }[] = [
  { kind: "opening", label: "सुरुवातीची शिल्लक (Tally मधून)", help: "Tally बंद करण्याच्या दिवशीची प्रत्येक खात्याची शिल्लक भरा. रोख/बँक/येणी = नावे; पुरवठादार देणी/कर्ज = जमा. फरक आपोआप जुळवला जातो.", lines: (c) => [{ account: c, side: "dr" }, { account: "bank", side: "dr" }] },
  { kind: "contra", label: "रोख बँकेत भरली", help: "दुकानातील रोख बँकेत जमा केली.", lines: (c) => [{ account: "bank", side: "dr" }, { account: c, side: "cr" }] },
  { kind: "contra", label: "बँकेतून रोख काढली", help: "बँकेतून पैसे काढून दुकानात आणले.", lines: (c) => [{ account: c, side: "dr" }, { account: "bank", side: "cr" }] },
  { kind: "capital", label: "मालकाने पैसे आणले (भांडवल)", help: "मालकाने व्यवसायात स्वतःचे पैसे घातले.", lines: () => [{ account: "bank", side: "dr" }, { account: "capital", side: "cr" }] },
  { kind: "drawings", label: "मालकाने पैसे घेतले", help: "मालकाने व्यवसायातून घरखर्चासाठी पैसे घेतले.", lines: (c) => [{ account: "drawings", side: "dr" }, { account: c, side: "cr" }] },
  { kind: "payment", label: "बँक चार्जेस / इतर खर्च", help: "बँक चार्ज, फी किंवा दुकानात नोंद न झालेला खर्च.", lines: () => [{ account: "exp:bank", side: "dr" }, { account: "bank", side: "cr" }] },
  { kind: "payment", label: "खजूर खरेदी", help: "विक्रीसाठी खजूर विकत घेतले (खजूरचा नफा बरोबर दिसण्यासाठी).", lines: () => [{ account: "purchase:khajur", side: "dr" }, { account: "bank", side: "cr" }] },
  { kind: "receipt", label: "इतर उत्पन्न", help: "विक्रीशिवाय आलेले पैसे (उदा. भाडे, व्याज).", lines: () => [{ account: "bank", side: "dr" }, { account: "income:other", side: "cr" }] },
  { kind: "journal", label: "जर्नल (मोकळी नोंद)", help: "कोणतीही नोंद — नावे आणि जमा समान हवे.", lines: () => [{ account: "", side: "dr" }, { account: "", side: "cr" }] },
];

export function VoucherForm({ accounts: initial, branches, today }: { accounts: Acc[]; branches: { id: number; name: string }[]; today: string }) {
  const tr = useTr();
  const router = useRouter();
  const [accounts, setAccounts] = useState(initial);
  const [tpl, setTpl] = useState(0);
  const [day, setDay] = useState(today);
  const [branch, setBranch] = useState<string>(String(branches[0]?.id ?? ""));
  const cashOf = (b: string) => `cash:${b || 0}`;
  const build = (i: number, b = branch): Ln[] => TEMPLATES[i].lines(cashOf(b)).map((l) => ({ key: k++, account: l.account, debit: "", credit: "" }));
  const [lines, setLines] = useState<Ln[]>(() => build(0));
  const [sides, setSides] = useState<("dr" | "cr")[]>(() => TEMPLATES[0].lines("").map((l) => l.side));
  const [amount, setAmount] = useState("");
  const [narration, setNarration] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [pending, start] = useTransition();
  const [newAcc, setNewAcc] = useState<{ name: string; grp: string } | null>(null);
  const t = TEMPLATES[tpl];
  const simple = t.kind !== "opening" && t.kind !== "journal"; // two lines, one amount

  const pick = (i: number) => { setTpl(i); setLines(build(i)); setSides(TEMPLATES[i].lines("").map((l) => l.side)); setAmount(""); setMsg({}); };
  const set = (key: number, p: Partial<Ln>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...p } : l)));
  const n = (v: string) => Number(v) || 0;
  const dr = simple ? n(amount) : lines.reduce((a, l) => a + n(l.debit), 0);
  const cr = simple ? n(amount) : lines.reduce((a, l) => a + n(l.credit), 0);

  const save = () => {
    setMsg({});
    const payload = simple
      ? lines.map((l, i) => ({ account: l.account, debit: sides[i] === "dr" ? n(amount) : 0, credit: sides[i] === "cr" ? n(amount) : 0 }))
      : lines.map((l) => ({ account: l.account, debit: n(l.debit), credit: n(l.credit) }));
    if (payload.some((l) => !l.account)) { setMsg({ err: tr("प्रत्येक ओळीचे खाते निवडा") }); return; }
    start(async () => {
      const r = await createVoucherAction({ day, kind: t.kind, branchId: branch ? Number(branch) : null, narration: narration || t.label, lines: payload });
      if (!r.ok) { setMsg({ err: r.error }); return; }
      setMsg({ ok: tr("नोंद #{0} सेव्ह झाली", r.id) }); setAmount(""); setNarration(""); setLines(build(tpl)); router.refresh();
    });
  };
  const addAccount = () => newAcc && start(async () => {
    const r = await createAccountAction(newAcc.name, newAcc.grp);
    if (!r.ok || !r.code) { setMsg({ err: r.error }); return; }
    setAccounts((a) => [...a, { code: r.code!, name: newAcc.name.trim(), grp: newAcc.grp }]); setNewAcc(null); setMsg({ ok: tr("नवीन खाते तयार झाले") });
  });

  const inp = "h-11 w-full rounded-xl border border-[#172B3A]/12 bg-white px-3 outline-none focus:border-[#0EA5A0]";
  const accSelect = (value: string, onChange: (v: string) => void) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inp} aria-label={tr("खाते")}>
      <option value="">{tr("— खाते निवडा —")}</option>
      {(["asset", "liability", "equity", "income", "expense"] as const).map((g) => (
        <optgroup key={g} label={tr(GRP_MR[g])}>{accounts.filter((a) => a.grp === g).map((a) => <option key={a.code} value={a.code}>{tr(a.name)}</option>)}</optgroup>
      ))}
    </select>
  );

  return (
    <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
      <h2 className="text-lg font-bold">{tr("नवीन नोंद (Voucher)")}</h2>
      <div className="flex flex-wrap gap-2">
        {TEMPLATES.map((x, i) => <button key={i} type="button" onClick={() => pick(i)} className={`!min-h-0 rounded-full px-3.5 py-2 text-sm font-bold ${tpl === i ? "bg-[#071D2B] text-white" : "bg-[#172B3A]/5 hover:bg-[#172B3A]/10"}`}>{tr(x.label)}</button>)}
      </div>
      <p className="rounded-xl bg-[#F5F7FA] px-3 py-2 text-sm text-[#172B3A]/75">{tr(t.help)}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block"><span className="mb-1 block text-xs font-semibold text-[#7A8794]">{tr("तारीख")}</span><input type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} className={inp} /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-[#7A8794]">{tr("शाखा (रोख कोणत्या गल्ल्याची)")}</span>
          <select value={branch} onChange={(e) => { setBranch(e.target.value); setLines(build(tpl, e.target.value)); }} className={inp}><option value="">{tr("मुख्य कार्यालय")}</option>{branches.map((b) => <option key={b.id} value={b.id}>{tr(b.name)}</option>)}</select></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-[#7A8794]">{tr("तपशील (Narration)")}</span><input value={narration} onChange={(e) => setNarration(e.target.value)} maxLength={250} placeholder={tr(t.label)} className={inp} /></label>
      </div>

      {simple ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {lines.map((l, i) => <label key={l.key} className="block"><span className="mb-1 block text-xs font-semibold text-[#7A8794]">{sides[i] === "dr" ? tr("नावे (Dr) — पैसे / किंमत कुठे गेली") : tr("जमा (Cr) — पैसे कुठून आले")}</span>{accSelect(l.account, (v) => set(l.key, { account: v }))}</label>)}
          <label className="block"><span className="mb-1 block text-xs font-semibold text-[#7A8794]">{tr("रक्कम (₹)")}</span><input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" className={inp + " text-lg font-extrabold"} /></label>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="hidden grid-cols-[1fr_140px_140px_40px] gap-2 px-1 text-xs font-semibold text-[#7A8794] sm:grid"><span>{tr("खाते")}</span><span>{tr("नावे (Dr) ₹")}</span><span>{tr("जमा (Cr) ₹")}</span><span /></div>
          {lines.map((l) => (
            <div key={l.key} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_140px_140px_40px]">
              <div className="col-span-2 sm:col-span-1">{accSelect(l.account, (v) => set(l.key, { account: v }))}</div>
              <input value={l.debit} onChange={(e) => set(l.key, { debit: e.target.value.replace(/[^\d.]/g, ""), credit: "" })} inputMode="decimal" placeholder={tr("नावे")} className={inp} />
              <input value={l.credit} onChange={(e) => set(l.key, { credit: e.target.value.replace(/[^\d.]/g, ""), debit: "" })} inputMode="decimal" placeholder={tr("जमा")} className={inp} />
              <button type="button" onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((x) => x.key !== l.key) : ls))} aria-label="Remove" className="grid size-11 !min-h-0 place-items-center rounded-lg text-[#DC5252] hover:bg-[#DC5252]/10"><Trash2 className="size-4" /></button>
            </div>
          ))}
          <button type="button" onClick={() => setLines((ls) => [...ls, { key: k++, account: "", debit: "", credit: "" }])} className="flex !min-h-0 h-10 items-center gap-1.5 rounded-lg border border-dashed border-[#0EA5A0] px-4 text-sm font-bold text-[#0B7F7B]"><Plus className="size-4" />{" "}{tr("आणखी खाते")}</button>
          <p className={`text-sm font-bold ${Math.abs(dr - cr) < 0.01 || t.kind === "opening" ? "text-[#7A8794]" : "text-[#DC5252]"}`}>{tr("नावे ₹")}{dr.toLocaleString("en-IN")}{" "}{tr("· जमा ₹")}{cr.toLocaleString("en-IN")}{t.kind === "opening" && Math.abs(dr - cr) >= 0.01 ? tr(" · फरक ₹{0} «सुरुवातीच्या शिलकीतील फरक» (भांडवल) मध्ये जाईल", Math.abs(dr - cr).toLocaleString("en-IN")) : Math.abs(dr - cr) >= 0.01 ? tr(" — समान हवे") : " ✓"}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending || (simple ? n(amount) <= 0 : dr + cr <= 0)} onClick={save} className="flex h-12 items-center gap-2 rounded-xl bg-[#16A36A] px-6 font-extrabold text-white hover:brightness-110 disabled:opacity-50">{pending && <Loader2 className="size-4 animate-spin" />}{" "}{tr("नोंद सेव्ह करा")}</button>
        {!newAcc ? <button type="button" onClick={() => setNewAcc({ name: "", grp: "asset" })} className="!min-h-0 text-sm font-bold text-[#0B7F7B] underline">{tr("+ नवीन खाते (उदा. कर्ज, फर्निचर, गाडी)")}</button> : (
          <span className="flex flex-wrap items-center gap-2">
            <input value={newAcc.name} onChange={(e) => setNewAcc({ ...newAcc, name: e.target.value })} placeholder={tr("खात्याचे नाव")} className={inp + " w-48"} />
            <select value={newAcc.grp} onChange={(e) => setNewAcc({ ...newAcc, grp: e.target.value })} className={inp + " w-36"}>{Object.entries(GRP_MR).map(([g, l]) => <option key={g} value={g}>{tr(l)}</option>)}</select>
            <button type="button" onClick={addAccount} className="h-11 rounded-xl bg-[#071D2B] px-4 text-sm font-bold text-white">{tr("तयार करा")}</button>
            <button type="button" onClick={() => setNewAcc(null)} className="!min-h-0 text-sm text-[#7A8794]">{tr("रद्द")}</button>
          </span>
        )}
        {msg.ok && <span className="text-sm font-bold text-[#16A36A]">{msg.ok}</span>}{msg.err && <span role="alert" className="text-sm font-bold text-[#DC5252]">{msg.err}</span>}
      </div>
    </div>
  );
}

export function DeleteVoucher({ id }: { id: number }) {
  const tr = useTr();
  const router = useRouter();
  const [p, start] = useTransition();
  return <button disabled={p} onClick={() => { if (window.confirm(tr("नोंद #{0} रद्द करायची?", id))) start(async () => { await deleteVoucherAction(id); router.refresh(); }); }} aria-label="Delete" className="grid size-9 !min-h-0 place-items-center rounded-lg text-[#DC5252] hover:bg-[#DC5252]/10"><Trash2 className="size-4" /></button>;
}
