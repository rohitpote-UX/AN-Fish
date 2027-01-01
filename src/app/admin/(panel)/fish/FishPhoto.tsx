"use client";

import { useTr } from "@/components/admin/Lang";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Fish, Loader2, Trash2 } from "lucide-react";
import { removeFishImageAction, uploadFishImageAction } from "./actions";

/**
 * Shrink a phone photo before upload: longest side 900 px, WEBP (JPEG where the browser can't make WEBP).
 * A 5 MB camera photo becomes ~80–200 KB, so uploads are quick even on mobile data.
 */
export async function compressImage(file: File, max = 900): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  const enc = (type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));
  let b = await enc("image/webp", 0.82);
  if (!b || b.type !== "image/webp") b = await enc("image/jpeg", 0.85);
  if (b && b.size > 1_200_000) b = await enc("image/jpeg", 0.6);
  if (!b) throw new Error("encode");
  return b;
}
const fileFor = (b: Blob) => new File([b], b.type === "image/webp" ? "fish.webp" : "fish.jpg", { type: b.type });

/** Tap the picture to choose / take a new photo. Used on the stock sheet and the fish list. */
export function FishPhoto({ fishId, name, image, size = 44, showRemove = false, rounded = "rounded-xl" }: {
  fishId: number; name: string; image: string | null; size?: number | "fill"; showRemove?: boolean; rounded?: string;
}) {
  const tr = useTr();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, start] = useTransition();
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const src = preview ?? image;

  const pick = (f: File | undefined) => {
    if (!f) return;
    setErr("");
    start(async () => {
      try {
        const blob = await compressImage(f);
        setPreview(URL.createObjectURL(blob));
        const fd = new FormData(); fd.append("image", fileFor(blob));
        const r = await uploadFishImageAction(fishId, fd);
        if (!r.ok) { setErr(r.error); setPreview(null); return; }
        router.refresh();
      } catch { setErr(tr("हा फोटो उघडता आला नाही")); setPreview(null); }
    });
  };
  const remove = () => {
    if (!window.confirm(tr("{0} चा फोटो काढायचा?", name))) return;
    start(async () => { await removeFishImageAction(fishId); setPreview(null); router.refresh(); });
  };
  const box = size === "fill" ? { width: "100%", aspectRatio: "4 / 3" } : { width: size, height: size };

  return (
    <div className={size === "fill" ? "w-full" : "shrink-0"}>
      <button type="button" onClick={() => input.current?.click()} disabled={busy} title={tr("फोटो बदला")} aria-label={tr("{0} फोटो बदला", name)}
        className={`group relative grid !min-h-0 place-items-center overflow-hidden bg-[#EEF3F6] ring-1 ring-[#071C2C]/8 ${rounded}`} style={box}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt={name} className="size-full object-contain p-1" /> : <Fish className="size-1/2 text-[#071C2C]/25" />}
        <span className={`absolute inset-0 grid place-items-center bg-black/45 text-white transition ${busy ? "opacity-100" : "opacity-0 group-hover:opacity-100"} ${!src && !busy ? "!opacity-100 bg-transparent text-[#0B7F7B]" : ""}`}>
          {busy ? <Loader2 className="size-5 animate-spin" /> : <span className="flex flex-col items-center gap-0.5 text-[10px] font-bold"><Camera className={size === "fill" ? "size-7" : "size-4"} />{size === "fill" || (typeof size === "number" && size >= 64) ? (src ? tr("फोटो बदला") : tr("फोटो जोडा")) : ""}</span>}
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      {showRemove && image?.startsWith("/api/fish-image/") && !busy && (
        <button type="button" onClick={remove} className="mt-1.5 flex !min-h-0 items-center gap-1 text-xs font-bold text-[#DC5252]/80 hover:text-[#DC5252]"><Trash2 className="size-3.5" />{" "}{tr("फोटो काढा")}</button>
      )}
      {err && <p role="alert" className="mt-1 text-xs font-bold text-[#DC5252]">{err}</p>}
    </div>
  );
}

/** Photo chooser inside a form (new fish): shows a preview and hands the compressed file to the parent. */
export function PhotoPicker({ onChange }: { onChange: (f: File | null) => void }) {
  const tr = useTr();
  const input = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try { const b = await compressImage(f); setSrc(URL.createObjectURL(b)); onChange(fileFor(b)); } catch { onChange(null); }
    setBusy(false);
  };
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={() => input.current?.click()} className="relative grid size-24 !min-h-0 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-[#0EA5A0]/50 bg-[#0EA5A0]/5 text-[#0B7F7B] hover:bg-[#0EA5A0]/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="" className="size-full object-contain" /> : busy ? <Loader2 className="size-6 animate-spin" /> : <span className="flex flex-col items-center gap-1 text-xs font-bold"><Camera className="size-6" />{tr("फोटो")}</span>}
      </button>
      <div className="text-xs text-[#7A8794]">
        <p className="font-bold text-[#172B3A]/80">{tr("माशाचा फोटो (ऐच्छिक)")}</p>
        <p>{tr("मोबाईलवरून थेट फोटो काढता येतो. हा फोटो सर्व शाखांमध्ये, बिलिंगमध्ये आणि वेबसाइटवर दिसतो.")}</p>
        {src && <button type="button" onClick={() => { setSrc(null); onChange(null); }} className="mt-1 !min-h-0 font-bold text-[#DC5252]">{tr("फोटो काढा")}</button>}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
