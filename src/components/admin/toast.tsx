"use client";

import { useTr } from "@/components/admin/Lang";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type Kind = "ok" | "error" | "info";
type T = { id: number; kind: Kind; msg: string };
const EV = "anf-toast";

/** Show a toast from anywhere in the admin panel. */
export function toast(msg: string, kind: Kind = "ok") {
  if (typeof window !== "undefined" && msg) window.dispatchEvent(new CustomEvent(EV, { detail: { msg, kind } }));
}

/** Fires a toast whenever a server-action state gets a new ok / error message. */
export function ToastOn({ st }: { st: { ok?: string; error?: string } | null | undefined }) {
  const last = useRef(st);
  useEffect(() => {
    if (!st || st === last.current) return;
    last.current = st;
    if (st.error) toast(st.error, "error");
    else if (st.ok) toast(st.ok, "ok");
  }, [st]);
  return null;
}

const STYLE: Record<Kind, { cls: string; Icon: typeof Info }> = {
  ok: { cls: "bg-[#0F2A22] text-white ring-[#16A36A]/40", Icon: CheckCircle2 },
  error: { cls: "bg-[#3A1414] text-white ring-[#DC5252]/50", Icon: AlertCircle },
  info: { cls: "bg-[#071D2B] text-white ring-white/15", Icon: Info },
};

export function Toaster() {
  const tr = useTr();
  const [list, setList] = useState<T[]>([]);
  useEffect(() => {
    let n = 0;
    const on = (e: Event) => {
      const { msg, kind } = (e as CustomEvent<{ msg: string; kind: Kind }>).detail;
      const id = ++n + Date.now();
      setList((l) => [...l.slice(-2), { id, kind, msg }]);
      setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), kind === "error" ? 6000 : 3200);
    };
    window.addEventListener(EV, on);
    return () => window.removeEventListener(EV, on);
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[90] flex flex-col items-center gap-2 px-4 lg:bottom-6 print:hidden">
      <AnimatePresence initial={false}>
        {list.map((t) => {
          const { cls, Icon } = STYLE[t.kind];
          return (
            <motion.div key={t.id} layout initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.96 }} transition={{ duration: 0.2 }}
              role={t.kind === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold shadow-2xl ring-1 ${cls}`}>
              <Icon className={`size-5 shrink-0 ${t.kind === "ok" ? "text-[#4ADE80]" : t.kind === "error" ? "text-[#F87171]" : "text-[#5EEAD4]"}`} />
              <span className="min-w-0 flex-1">{t.msg}</span>
              <button onClick={() => setList((l) => l.filter((x) => x.id !== t.id))} aria-label={tr("बंद")} className="grid size-7 !min-h-0 shrink-0 place-items-center rounded-lg text-white/60 hover:bg-white/10"><X className="size-4" /></button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
