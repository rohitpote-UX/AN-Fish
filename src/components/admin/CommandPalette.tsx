"use client";

import { useTr } from "@/components/admin/Lang";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ClipboardList, CornerDownLeft, Fish, Receipt, Search, User, type LucideIcon } from "lucide-react";
import { quickSearch, type Hit } from "@/app/admin/(panel)/shell-actions";

export type PalettePage = { href: string; label: string; group: string };
type Row = { key: string; title: string; sub: string; href: string; Icon: LucideIcon };
const KIND_ICON: Record<Hit["kind"], LucideIcon> = { fish: Fish, bill: Receipt, customer: User, order: ClipboardList };
export const OPEN_PALETTE = "anf-palette";

/** Ctrl+K / ⌘K: jump to any page, or find a fish, bill, customer or order. */
export function CommandPalette({ pages }: { pages: PalettePage[] }) {
  const tr = useTr();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [sel, setSel] = useState(0);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const reset = () => { setQ(""); setHits([]); setSel(0); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); reset(); setOpen((v) => !v); }
      else if (e.key === "Escape") setOpen(false);
    };
    const ext = () => { reset(); setOpen(true); };
    window.addEventListener("keydown", key);
    window.addEventListener(OPEN_PALETTE, ext);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener(OPEN_PALETTE, ext); };
  }, []);
  useEffect(() => { if (open) { const t = setTimeout(() => input.current?.focus(), 30); return () => clearTimeout(t); } }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const t = setTimeout(() => start(async () => setHits(await quickSearch(term))), 220);
    return () => clearTimeout(t);
  }, [q]);

  const rows: Row[] = useMemo(() => {
    const t = q.trim().toLowerCase();
    const pg = pages.filter((p) => !t || p.label.toLowerCase().includes(t) || p.group.toLowerCase().includes(t))
      .slice(0, t ? 6 : 8).map((p) => ({ key: `p${p.href}`, title: p.label, sub: p.group, href: p.href, Icon: ArrowRight }));
    return [...pg, ...(q.trim().length < 2 ? [] : hits).map((h, i) => ({ key: `h${i}`, title: h.title, sub: h.sub, href: h.href, Icon: KIND_ICON[h.kind] }))];
  }, [q, hits, pages]);

  const go = (r?: Row) => { if (!r) return; setOpen(false); router.push(r.href); };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-start justify-center bg-[#071D2B]/50 p-4 pt-[calc(12vh+var(--sat))] backdrop-blur-sm print:hidden"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
          <motion.div role="dialog" aria-label={tr("शोधा")} onClick={(e) => e.stopPropagation()}
            initial={{ y: -12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -8, scale: 0.98 }} transition={{ duration: 0.16 }}
            className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-[#172B3A]/10">
            <div className="flex items-center gap-3 border-b border-[#172B3A]/8 px-4">
              <Search className="size-5 shrink-0 text-[#7A8794]" />
              <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(rows.length - 1, s + 1)); }
                  else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
                  else if (e.key === "Enter") { e.preventDefault(); go(rows[sel]); }
                }}
                placeholder={tr("पान, मासा, बिल क्र., ग्राहक किंवा #ऑर्डर शोधा…")} className="h-14 min-w-0 flex-1 bg-transparent text-base font-semibold outline-none" />
              <kbd className="hidden rounded-md bg-[#172B3A]/6 px-2 py-1 text-[11px] font-bold text-[#7A8794] sm:block">Esc</kbd>
            </div>
            <ul className="max-h-[55vh] overflow-y-auto p-2">
              {rows.length === 0 && <li className="px-3 py-8 text-center text-sm font-semibold text-[#7A8794]">{pending ? tr("शोधत आहे…") : tr("काही सापडले नाही")}</li>}
              {rows.map((r, i) => (
                <li key={r.key}>
                  <button onMouseEnter={() => setSel(i)} onClick={() => go(r)}
                    className={`flex w-full !min-h-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left ${i === sel ? "bg-[#0EA5A0]/10" : ""}`}>
                    <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${i === sel ? "bg-[#0EA5A0] text-white" : "bg-[#172B3A]/6 text-[#172B3A]/70"}`}><r.Icon className="size-4.5" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{tr(r.title)}</span><span className="block truncate text-xs text-[#7A8794]">{tr(r.sub)}</span></span>
                    {i === sel && <CornerDownLeft className="size-4 shrink-0 text-[#0EA5A0]" />}
                  </button>
                </li>
              ))}
            </ul>
            <div className="hidden items-center gap-4 border-t border-[#172B3A]/8 px-4 py-2 text-[11px] font-semibold text-[#7A8794] sm:flex">
              <span>{tr("↑↓ निवडा")}</span><span>{tr("Enter उघडा")}</span><span className="ml-auto">Ctrl + K</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
