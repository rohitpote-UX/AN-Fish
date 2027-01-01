"use client";

import { useTr } from "@/components/admin/Lang";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ClipboardList, Eye, EyeOff } from "lucide-react";
import { toast } from "@/components/admin/toast";
import { setOrdersSectionAction } from "./actions";

/** Abnexa only: show or hide the fish «ऑर्डर्स» section for every admin login. */
export function OrdersSwitch({ initial, ordersHref }: { initial: boolean; ordersHref: string }) {
  const tr = useTr();
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const flip = () => {
    const next = !on;
    setOn(next);
    start(async () => {
      try {
        const r = await setOrdersSectionAction(next);
        toast(r.ok, "ok");
      } catch {
        setOn(!next);
        toast(tr("बदल सेव्ह झाला नाही, पुन्हा प्रयत्न करा"), "error");
      }
    });
  };
  return (
    <section className={`flex flex-col gap-4 rounded-2xl p-5 shadow-sm ring-1 sm:flex-row sm:items-center ${on ? "bg-[#0EA5A0]/8 ring-[#0EA5A0]/30" : "bg-white ring-[#172B3A]/8"}`}>
      <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${on ? "bg-[#0EA5A0] text-white" : "bg-[#172B3A]/8 text-[#172B3A]/60"}`}><ClipboardList className="size-6" /></span>
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold">{tr("माशांच्या ऑर्डर्स (अ‍ॅडमिन)")}</h2>
        <p className="text-sm text-[#5F6E7B]">
          {on ? tr("चालू: मुख्य कार्यालय आणि शाखांना «ऑर्डर्स» दिसते.") : tr("बंद: «ऑर्डर्स» कोणाच्याही मेनूमध्ये दिसत नाही. खजूर ऑर्डर्स चालूच आहेत.")}{" "}
          <Link href={ordersHref} className="!min-h-0 font-bold text-[#0B7F7B] hover:underline">{tr("जुन्या ऑर्डर्स पहा →")}</Link>
        </p>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label={tr("ऑर्डर्स विभाग दाखवा")} onClick={flip} disabled={pending}
        className={`flex h-12 shrink-0 items-center justify-center gap-3 self-start rounded-full pl-2 pr-5 font-bold transition disabled:opacity-60 sm:self-auto ${on ? "bg-[#0EA5A0] text-white" : "bg-[#172B3A]/10 text-[#172B3A]"}`}>
        <span className={`grid size-8 place-items-center rounded-full bg-white shadow ${on ? "text-[#0EA5A0]" : "text-[#7A8794]"}`}>{on ? <Eye className="size-4.5" /> : <EyeOff className="size-4.5" />}</span>
        {on ? tr("ऑर्डर्स दिसत आहे") : tr("ऑर्डर्स लपवलेले")}
      </button>
    </section>
  );
}
