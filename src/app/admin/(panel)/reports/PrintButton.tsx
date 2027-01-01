"use client";

import { useTr } from "@/components/admin/Lang";
import { FileText } from "lucide-react";

export function PrintButton() {
  const tr = useTr();
  return (
    <button onClick={() => window.print()} className="flex h-11 items-center gap-2 rounded-xl bg-[#DC5252] px-4 text-sm font-bold text-white hover:brightness-110">
      <FileText className="size-4" />{" "}{tr("PDF / प्रिंट")}
    </button>
  );
}
