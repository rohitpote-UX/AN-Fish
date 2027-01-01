"use client";

import { useTr } from "@/components/admin/Lang";
import { ToastOn } from "@/components/admin/toast";

import { useActionState } from "react";
import { createHeadAction, resetHeadPasswordAction, toggleHeadAction, type AccState } from "./actions";

const inp = "h-11 w-full rounded-lg border border-[#071C2C]/15 bg-white px-3 outline-none focus:border-[#0EA5A0]";

export function CreateHeadForm() {
  const tr = useTr();
  const [st, action, pending] = useActionState<AccState, FormData>(createHeadAction, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-3">
      <label className="block"><span className="mb-1 block text-xs font-semibold text-[#071C2C]/60">{tr("नाव")}</span><input name="name" required className={inp} /></label>
      <label className="block"><span className="mb-1 block text-xs font-semibold text-[#071C2C]/60">{tr("लॉगिन आयडी (मोबाईल / ईमेल)")}</span><input name="loginId" required autoComplete="off" className={inp} /></label>
      <label className="block"><span className="mb-1 block text-xs font-semibold text-[#071C2C]/60">{tr("पासवर्ड (किमान ८)")}</span><input name="password" type="text" minLength={8} required autoComplete="off" className={inp} /></label>
      <div className="flex items-center gap-3 sm:col-span-3">
        <button disabled={pending} className="h-11 rounded-lg bg-[#0EA5A0] px-5 text-sm font-bold text-white hover:bg-[#071C2C]">{tr("खाते तयार करा")}</button>
        <ToastOn st={st} />{st.ok && <span className="text-sm font-bold text-[#0EA5A0]">{st.ok}</span>}
        {st.error && <span className="text-sm font-bold text-red-600">{st.error}</span>}
      </div>
    </form>
  );
}

export function HeadRow({ id, name, loginId, active }: { id: number; name: string; loginId: string; active: boolean }) {
  const tr = useTr();
  const [st, action, pending] = useActionState<AccState, FormData>(resetHeadPasswordAction.bind(null, id), {});
  return (
    <li className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-[#071C2C]/10 p-4">
      <div>
        <p className="font-extrabold">{name} {!active && <span className="ml-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">{tr("बंद")}</span>}</p>
        <p className="text-sm text-[#071C2C]/60">{loginId}</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <form action={action} className="flex items-end gap-2">
          <input name="password" type="text" minLength={8} required placeholder={tr("नवीन पासवर्ड")} autoComplete="off" className={inp + " w-44"} />
          <button disabled={pending} className="h-11 rounded-lg bg-[#071C2C] px-3 text-sm font-bold text-white hover:bg-[#0EA5A0]">{tr("बदला")}</button>
        </form>
        <form action={toggleHeadAction.bind(null, id)}>
          <button className="h-11 rounded-lg border border-[#071C2C]/20 px-3 text-sm font-bold hover:bg-[#071C2C]/5">{active ? tr("बंद करा") : tr("सुरू करा")}</button>
        </form>
        <ToastOn st={st} />{st.ok && <span className="text-sm font-bold text-[#0EA5A0]">{st.ok}</span>}
        {st.error && <span className="text-sm font-bold text-red-600">{st.error}</span>}
      </div>
    </li>
  );
}
