"use client";

import { useTr } from "@/components/admin/Lang";
import { useState, useTransition } from "react";
import { Eye, EyeOff, Globe } from "lucide-react";
import { setFishPricesAction } from "./actions";
import { toast } from "@/components/admin/toast";

/** One big switch: show or hide today's fish prices on the public website. */
export function PriceSwitch({ initial, priced, updatedAt }: { initial: boolean; priced: number; updatedAt: string | null }) {
  const tr = useTr();
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const flip = () => {
    const next = !on;
    setOn(next);
    start(async () => {
      const r = await setFishPricesAction(next);
      if (r.error) { setOn(!next); toast(r.error, "error"); } else toast(r.ok ?? "", "ok");
    });
  };
  return (
    <section className={`flex flex-col gap-4 rounded-2xl p-5 shadow-sm ring-1 sm:flex-row sm:items-center ${on ? "bg-[#0EA5A0]/8 ring-[#0EA5A0]/30" : "bg-white ring-[#172B3A]/8"}`}>
      <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${on ? "bg-[#0EA5A0] text-white" : "bg-[#172B3A]/8 text-[#172B3A]/60"}`}><Globe className="size-6" /></span>
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold">{tr("वेबसाइटवर माशांचे भाव")}</h2>
        <p className="text-sm text-[#7A8794]">
          {on
            ? tr("चालू — ग्राहकांना वेबसाइटवर आजचे भाव दिसतात (स्टॉक शीटवरून आपोआप). आज {0} माशांचे भाव भरले{1}.", priced, updatedAt ? tr(" · शेवटचा बदल {0}", updatedAt) : "")
            : tr("बंद — वेबसाइटवर भावाऐवजी «भाव दालनात विचारा» दिसते.")}
        </p>
      </div>
      <button type="button" role="switch" aria-checked={on} onClick={flip} disabled={pending}
        className={`flex h-12 shrink-0 items-center gap-3 rounded-full pl-2 pr-5 font-bold transition disabled:opacity-60 ${on ? "bg-[#0EA5A0] text-white" : "bg-[#172B3A]/10 text-[#172B3A]"}`}>
        <span className={`grid size-8 place-items-center rounded-full bg-white shadow transition ${on ? "translate-x-0 text-[#0EA5A0]" : "text-[#7A8794]"}`}>{on ? <Eye className="size-4.5" /> : <EyeOff className="size-4.5" />}</span>
        {on ? tr("भाव दाखवत आहे") : tr("भाव लपवलेले")}
      </button>
    </section>
  );
}
