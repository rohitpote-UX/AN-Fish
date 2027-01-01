"use client";

import { createContext, useContext, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_LANG_COOKIE, trFor, type AdminLang, type Names } from "@/lib/adminTr";

const LangContext = createContext<{ lang: AdminLang; names: Names }>({ lang: "mr", names: {} });

/** `names`: Marathi → English names of fish, categories and branches from the database. */
export function LangProvider({ lang, names, children }: { lang: AdminLang; names: Names; children: React.ReactNode }) {
  const value = useMemo(() => ({ lang, names }), [lang, names]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useAdminLang = () => useContext(LangContext).lang;
/** Translator for admin client components. */
export function useTr() {
  const { lang, names } = useContext(LangContext);
  return useMemo(() => trFor(lang, names), [lang, names]);
}

const remember = (l: AdminLang) => { document.cookie = `${ADMIN_LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`; };

/** मराठी / English. Remembered on this device for a year; unsaved form entries stay as they are. */
export function LangSwitch({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  const lang = useAdminLang();
  const router = useRouter();
  const [busy, start] = useTransition();
  const pick = (l: AdminLang) => {
    if (l === lang) return;
    remember(l);
    start(() => router.refresh());
  };
  return (
    <div role="group" aria-label="भाषा / Language" aria-busy={busy} className={`flex shrink-0 rounded-xl p-0.5 ${dark ? "bg-white/10" : "bg-[#172B3A]/6"} ${busy ? "opacity-60" : ""} ${className}`}>
      {(["mr", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          aria-label={l === "mr" ? "मराठी" : "English"}
          onClick={() => pick(l)}
          className={`!min-h-0 h-9 rounded-[10px] px-2.5 text-[13px] font-bold transition-colors ${lang === l ? "bg-white text-[#0B7F7B] shadow-sm" : dark ? "text-white/75 hover:text-white" : "text-[#4E6070] hover:text-[#172B3A]"}`}
        >
          <span className="sm:hidden">{l === "mr" ? "म" : "EN"}</span>
          <span className="hidden sm:inline">{l === "mr" ? "मराठी" : "English"}</span>
        </button>
      ))}
    </div>
  );
}
