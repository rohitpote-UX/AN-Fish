import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/** Friendly empty list: icon, what it means, and (optionally) the next step. */
export function EmptyState({ icon: Icon, title, text, href, cta }: { icon: LucideIcon; title: string; text?: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-[#0EA5A0]/10 text-[#0EA5A0]"><Icon className="size-8" /></span>
      <p className="mt-4 text-lg font-extrabold">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-[#7A8794]">{text}</p>}
      {href && cta && <Link href={href} className="mt-5 flex h-11 items-center rounded-xl bg-[#0EA5A0] px-5 text-sm font-bold text-white hover:bg-[#071D2B]">{cta}</Link>}
    </div>
  );
}
