"use client";

import { useTr } from "@/components/admin/Lang";
import { useEffect, useState } from "react";
import { Bluetooth, CheckCircle2, Loader2, Printer, X } from "lucide-react";
import type { BillData } from "@/lib/pos";
import type { PrintOpts } from "@/lib/billRender";
import { bluetoothSupported, choosePrinter, disconnectPrinter, getPrinterPref, printBillBluetooth, setPrinterPref, type PrinterPref } from "@/lib/btPrinter";


/** Pick how this device prints: straight to a Bluetooth printer, or through the browser's print window. */
export function PrinterSetup({ sample, opts, compact = false }: { sample: BillData; opts: PrintOpts; compact?: boolean }) {
  const tr = useTr();
  const [pref, setPref] = useState<PrinterPref>({ mode: "browser" });
  const [supported, setSupported] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [open, setOpen] = useState(false);
  // localStorage / navigator only exist in the browser, so read them after mount (keeps server and client HTML equal)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setPref(getPrinterPref()); setSupported(bluetoothSupported()); }, []);

  const pick = async () => {
    setMsg({}); setBusy(true);
    try { const name = await choosePrinter(); setPref({ mode: "bt", name }); setMsg({ ok: tr("{0} जोडला. आता «प्रिंट करा» दाबताच थेट प्रिंट होईल.", name) }); }
    catch (e) {
      const m = e instanceof Error ? e.message : "";
      setMsg({ err: m === "NO_WRITE" ? tr("हा प्रिंटर ब्लूटूथ (BLE) प्रिंटिंग सपोर्ट करत नाही.") : /cancel|NotFound/i.test(m + (e as { name?: string })?.name) ? tr("प्रिंटर निवडला नाही.") : tr("प्रिंटरशी जोडता आले नाही. प्रिंटर चालू आहे आणि जवळ आहे का ते पहा.") });
    }
    setBusy(false);
  };
  const test = async () => {
    setMsg({}); setBusy(true);
    try { await printBillBluetooth(sample, opts); setMsg({ ok: tr("टेस्ट बिल प्रिंटरला पाठवले.") }); }
    catch { setMsg({ err: tr("टेस्ट प्रिंट झाली नाही. पुन्हा «प्रिंटर निवडा» करा.") }); }
    setBusy(false);
  };
  const useBrowser = () => { disconnectPrinter(); const p: PrinterPref = { mode: "browser" }; setPrinterPref(p); setPref(p); setMsg({ ok: tr("आता प्रिंट करताना नेहमीची प्रिंट विंडो उघडेल.") }); };

  const body = (
    <div className="space-y-3">
      <div className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${pref.mode === "bt" ? "bg-[#16A36A]/10" : "bg-[#F5F7FA]"}`}>
        {pref.mode === "bt" ? <Bluetooth className="size-5 text-[#16A36A]" /> : <Printer className="size-5 text-[#7A8794]" />}
        <div className="min-w-0 text-sm">
          <p className="font-extrabold">{pref.mode === "bt" ? tr("ब्लूटूथ प्रिंटर: {0}", pref.name ?? "") : tr("ब्राउझरची प्रिंट विंडो")}</p>
          <p className="text-xs text-[#7A8794]">{pref.mode === "bt" ? tr("प्रिंट करा दाबताच थेट प्रिंट होते (विंडो नाही)") : tr("प्रत्येक वेळी प्रिंट विंडो उघडते")}</p>
        </div>
      </div>
      {!supported ? (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">{tr("या ब्राउझरमध्ये ब्लूटूथ प्रिंटिंग चालत नाही. Google Chrome वापरा.")}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={pick} disabled={busy} className="flex !min-h-0 h-11 items-center gap-2 rounded-xl bg-[#071D2B] px-4 text-sm font-extrabold text-white hover:bg-[#0EA5A0] disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Bluetooth className="size-4" />} {pref.mode === "bt" ? tr("प्रिंटर बदला") : tr("ब्लूटूथ प्रिंटर निवडा")}
          </button>
          {pref.mode === "bt" && <button type="button" onClick={test} disabled={busy} className="flex !min-h-0 h-11 items-center gap-2 rounded-xl border-2 border-[#071D2B] px-4 text-sm font-extrabold hover:bg-[#071D2B] hover:text-white disabled:opacity-60"><Printer className="size-4" />{" "}{tr("टेस्ट प्रिंट")}</button>}
          {pref.mode === "bt" && <button type="button" onClick={useBrowser} className="!min-h-0 h-11 rounded-xl px-3 text-sm font-bold text-[#7A8794] hover:bg-[#172B3A]/5">{tr("प्रिंट विंडो वापरा")}</button>}
        </div>
      )}
      {msg.ok && <p className="flex items-center gap-1.5 text-sm font-bold text-[#16A36A]"><CheckCircle2 className="size-4" /> {msg.ok}</p>}
      {msg.err && <p role="alert" className="text-sm font-bold text-[#DC5252]">{msg.err}</p>}
      <p className="text-xs text-[#7A8794]">{tr("प्रिंटर चालू करा → «ब्लूटूथ प्रिंटर निवडा» → यादीतून तुमचा प्रिंटर निवडा → Pair. ही निवड फक्त या कॉम्प्युटर / मोबाईलसाठी लक्षात राहते.")}</p>
    </div>
  );

  if (!compact) return body;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`flex !min-h-0 h-10 items-center gap-2 rounded-full px-4 text-sm font-bold ring-1 ${pref.mode === "bt" ? "bg-[#16A36A]/10 text-[#16A36A] ring-[#16A36A]/30" : "bg-white text-[#172B3A]/75 ring-[#172B3A]/12"}`}>
        {pref.mode === "bt" ? <Bluetooth className="size-4" /> : <Printer className="size-4" />} {pref.mode === "bt" ? tr("प्रिंटर: {0}", pref.name ?? "") : tr("प्रिंटर निवडा")}
      </button>
      {open && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/50 px-3 pb-[calc(0.75rem+var(--sab))] pt-[calc(0.75rem+var(--sat))] print:hidden" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">{tr("प्रिंटर सेटिंग")}</h2><button onClick={() => setOpen(false)} aria-label="Close" className="grid size-10 place-items-center rounded-lg hover:bg-[#172B3A]/5"><X className="size-5" /></button></div>
            {body}
          </div>
        </div>
      )}
    </>
  );
}
