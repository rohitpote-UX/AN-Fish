"use client";

import { useTr } from "@/components/admin/Lang";
import { ToastOn } from "@/components/admin/toast";

import { useActionState, useState } from "react";
import { Loader2, Minus, Plus, Printer } from "lucide-react";
import type { BillData } from "@/lib/pos";
import type { BillLang, BranchSettings } from "@/lib/branchSettings";
import type { PrintOpts } from "@/lib/billRender";
import { PrintPageStyle, Receipt } from "../pos/Receipt";
import { saveSettingsAction, type SettingsState } from "./actions";
import { PrinterSetup } from "../pos/PrinterSetup";
import { printBill } from "@/lib/btPrinter";

const inp = "h-12 w-full rounded-xl border border-[#172B3A]/15 bg-white px-3.5 text-base outline-none focus:border-[#0EA5A0] focus:ring-4 focus:ring-[#0EA5A0]/15";

export function SettingsForm({ branchId, initial, sample }: { branchId: number; initial: BranchSettings; sample: BillData }) {
  const tr = useTr();
  const [st, action, pending] = useActionState<SettingsState, FormData>(saveSettingsAction.bind(null, branchId), {});
  const [paper, setPaper] = useState<58 | 80>(initial.paperMm);
  const [auto, setAuto] = useState(initial.autoPrint);
  const [header, setHeader] = useState(initial.headerExtra);
  const [footer, setFooter] = useState(initial.footerText);
  const [footerEn, setFooterEn] = useState(initial.footerEn);
  const [billAddress, setBillAddress] = useState(initial.billAddress);
  const [lang, setLang] = useState<BillLang>(initial.billLang);
  const [mTop, setMTop] = useState(initial.marginTop);
  const [mBottom, setMBottom] = useState(initial.marginBottom);
  const opts: PrintOpts = { paperMm: paper, billLang: lang, headerExtra: header, billAddress, footerText: footer, footerEn, marginTop: mTop, marginBottom: mBottom };
  const stepper = (label: string, hint: string, name: string, v: number, set: (n: number) => void) => (
    <div className="rounded-xl bg-[#F5F7FA] p-3">
      <p className="text-sm font-bold">{label}</p>
      <p className="mb-2 text-xs text-[#7A8794]">{hint}</p>
      <input type="hidden" name={name} value={v} />
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => set(Math.max(0, v - 1))} aria-label={tr("{0} कमी", label)} className="grid size-11 place-items-center rounded-xl bg-white ring-1 ring-[#172B3A]/12 hover:ring-[#0EA5A0]"><Minus className="size-4" /></button>
        <span className="min-w-[72px] text-center text-xl font-extrabold tabular-nums">{v} mm</span>
        <button type="button" onClick={() => set(Math.min(40, v + 1))} aria-label={tr("{0} जास्त", label)} className="grid size-11 place-items-center rounded-xl bg-white ring-1 ring-[#172B3A]/12 hover:ring-[#0EA5A0]"><Plus className="size-4" /></button>
      </div>
    </div>
  );

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px] print:hidden">
        <form action={action} className="space-y-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8 sm:p-6">
          <section>
            <h2 className="text-lg font-bold">{tr("थर्मल प्रिंटर")}</h2>
            <p className="mb-3 text-sm text-[#7A8794]">{tr("तुमच्या प्रिंटरच्या कागदाची रुंदी निवडा. ही सेटिंग या शाखेच्या सर्व काउंटरवर लागू होते.")}</p>
            <input type="hidden" name="paper" value={paper} />
            <div className="grid grid-cols-2 gap-3">
              {([58, 80] as const).map((w) => (
                <button key={w} type="button" onClick={() => setPaper(w)} className={`rounded-2xl border-2 p-4 text-left transition ${paper === w ? "border-[#0EA5A0] bg-[#0EA5A0]/8" : "border-[#172B3A]/12 hover:border-[#0EA5A0]/50"}`}>
                  <p className="text-2xl font-extrabold">{w} mm</p>
                  <p className="text-xs font-semibold text-[#7A8794]">{w === 58 ? tr("छोटा प्रिंटर (२ इंच)") : tr("मानक काउंटर प्रिंटर (३ इंच)")}</p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold">{tr("बिलाची भाषा")}</h2>
            <p className="mb-3 text-sm text-[#7A8794]">{tr("बिलावर कोणत्या भाषेत छापायचे ते निवडा.")}</p>
            <input type="hidden" name="billLang" value={lang} />
            <div className="grid grid-cols-3 gap-3">
              {([["mr", tr("मराठी"), tr("फक्त मराठी")], ["en", "English", "Only English"], ["both", tr("मराठी + English"), tr("दोन्ही भाषा")]] as const).map(([id, t, d]) => (
                <button key={id} type="button" onClick={() => setLang(id)} className={`rounded-2xl border-2 p-3 text-left transition ${lang === id ? "border-[#0EA5A0] bg-[#0EA5A0]/8" : "border-[#172B3A]/12 hover:border-[#0EA5A0]/50"}`}>
                  <p className="text-base font-extrabold">{t}</p>
                  <p className="text-xs font-semibold text-[#7A8794]">{d}</p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold">{tr("प्रिंटर मार्जिन")}</h2>
            <p className="mb-3 text-sm text-[#7A8794]">{tr("बिलाच्या वर आणि खाली किती कोरा कागद सोडायचा. खालचा मार्जिन वाढवल्यास बिल फाडायला सोपे जाते.")}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {stepper(tr("वरचा मार्जिन"), tr("बिल सुरू होण्याआधी"), "marginTop", mTop, setMTop)}
              {stepper(tr("खालचा मार्जिन"), tr("बिल संपल्यानंतर"), "marginBottom", mBottom, setMBottom)}
            </div>
          </section>

          <section className="space-y-3">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-[#F5F7FA] p-4">
              <span>
                <span className="block font-bold">{tr("पैसे घेतल्यावर बिल आपोआप प्रिंट करा")}</span>
                <span className="block text-xs text-[#7A8794]">{tr("«पैसे घ्या» ने पेमेंट झाल्यावर लगेच प्रिंट. बंद असल्यास काउंटरवरचा माणूस «प्रिंट करा» दाबतो.")}</span>
              </span>
              <input type="checkbox" name="autoPrint" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="size-6 shrink-0 accent-[#0EA5A0]" />
            </label>
          </section>

          <section>
            <h2 className="text-lg font-bold">{tr("कमी स्टॉक सूचना")}</h2>
            <p className="mb-3 text-sm text-[#7A8794]">{tr("एखाद्या माशाची शिल्लक या वजनापेक्षा कमी झाली की मॅनेजरच्या स्क्रीनवर सूचना दिसते.")}</p>
            <label className="flex items-center gap-3"><input name="lowStock" type="number" step="0.5" min="0" defaultValue={initial.lowStockKg} className={inp + " max-w-[160px]"} /><span className="font-bold">kg</span></label>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-bold">{tr("बिलावरचा मजकूर")}</h2>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">{tr("बिलावरचा छोटा पत्ता (ऐच्छिक)")}</span>
              <input name="billAddress" value={billAddress} onChange={(e) => setBillAddress(e.target.value)} maxLength={80} className={inp} placeholder={tr("उदा. कोल्हापूर नाका, कराड")} />
              <span className="mt-1 block text-xs text-[#7A8794]">{tr("रिकामे ठेवल्यास पूर्ण पत्त्याचा पहिला आणि शेवटचा भाग आपोआप छापला जातो.")}</span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">{tr("पत्त्याखालची अतिरिक्त ओळ (ऐच्छिक)")}</span>
              <input name="headerExtra" value={header} onChange={(e) => setHeader(e.target.value)} maxLength={120} className={inp} placeholder={tr("उदा. परवाना क्र. / GST क्र. (तुमचा खरा नंबर टाका)")} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">{tr("बिलाच्या शेवटची ओळ (मराठी)")}</span>
              <input name="footerText" value={footer} onChange={(e) => setFooter(e.target.value)} required maxLength={120} className={inp} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">{tr("बिलाच्या शेवटची ओळ (English)")}</span>
              <input name="footerEn" value={footerEn} onChange={(e) => setFooterEn(e.target.value)} required maxLength={120} className={inp} />
            </label>
          </section>

          {st.error && <p role="alert" className="rounded-xl bg-[#DC5252]/10 px-4 py-3 text-sm font-bold text-[#DC5252]">{st.error}</p>}
          <ToastOn st={st} />{st.ok && <p className="rounded-xl bg-[#16A36A]/10 px-4 py-3 text-sm font-bold text-[#16A36A]">{st.ok}</p>}
          <button disabled={pending} className="flex h-12 items-center gap-2 rounded-xl bg-[#071D2B] px-8 text-base font-bold text-white hover:bg-[#0EA5A0] disabled:opacity-70">
            {pending && <Loader2 className="size-5 animate-spin" />}{" "}{tr("सेटिंग्ज सेव्ह करा")}
          </button>
        </form>

        <aside className="space-y-3">
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#172B3A]/8">
            <p className="mb-3 text-sm font-extrabold">{tr("प्रिंटर (या कॉम्प्युटरसाठी)")}</p>
            <PrinterSetup sample={sample} opts={opts} />
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#172B3A]/8">
            <p className="mb-3 text-sm font-extrabold">{tr("बिलाचा नमुना (")}{paper} mm) <span className="font-semibold text-[#7A8794]">{tr("· बदल लगेच इथे दिसतात")}</span></p>
            <div className="overflow-x-auto rounded-xl bg-[#E9EDF0] p-3"><div className="mx-auto w-fit shadow-md"><Receipt bill={sample} opts={opts} /></div></div>
            <button type="button" onClick={() => void printBill(sample, opts)} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#071D2B] text-sm font-extrabold hover:bg-[#071D2B] hover:text-white">
              <Printer className="size-4" />{" "}{tr("टेस्ट प्रिंट (नमुना बिल)")}
            </button>
            <p className="mt-2 text-xs text-[#7A8794]">{tr("ब्लूटूथ प्रिंटर निवडला नसेल तर प्रिंट विंडोमध्ये कागद")}{" "}{paper}{" "}{tr("mm निवडा आणि «Headers and footers» बंद ठेवा. हे नमुना बिल आहे, खरे बिल नाही.")}</p>
          </div>
        </aside>
      </div>
      <div className="hidden print:block"><PrintPageStyle widthMm={paper} /><Receipt bill={sample} opts={opts} print /></div>
    </>
  );
}
