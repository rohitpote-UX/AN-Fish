"use client";

import { useTr } from "@/components/admin/Lang";
import { useEffect, useState } from "react";
import type { BillData } from "@/lib/pos";
import { billFontReady, drawBill, type PrintOpts } from "@/lib/billRender";

/**
 * The bill as an image, drawn by the same code that feeds the Bluetooth printer, so the preview,
 * the browser print and the thermal print are identical. `print` = the copy used by the browser's print.
 */
export function Receipt({ bill, opts, print = false }: { bill: BillData; opts: PrintOpts; print?: boolean }) {
  const tr = useTr();
  const [src, setSrc] = useState<string | null>(null);
  const key = JSON.stringify([bill, opts]);
  useEffect(() => {
    let live = true;
    billFontReady().then(() => { if (live) setSrc(drawBill(bill, opts).toDataURL("image/png")); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const width = print ? `${opts.paperMm}mm` : opts.paperMm === 58 ? 290 : 360;
  if (!src) return <div style={{ width, height: print ? 0 : 420 }} className={print ? "" : "animate-pulse bg-white"} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={tr("बिल क्र. {0}", bill.billNo)} style={{ width, display: "block", imageRendering: "pixelated", background: "#fff" }} />;
}

/** Sets the paper size for the browser's print dialog. */
export function PrintPageStyle({ widthMm }: { widthMm: 58 | 80 }) {
  return <style>{`@media print { @page { size: ${widthMm}mm auto; margin: 0; } html, body { background: #fff !important; width: ${widthMm}mm; margin: 0; padding: 0; } }`}</style>;
}
