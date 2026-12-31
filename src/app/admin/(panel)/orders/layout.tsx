import { redirect } from "next/navigation";
import { adminHref, requireSession } from "@/lib/adminAuth";
import { showFishOrders } from "@/lib/siteSettings";

/** While the fish orders section is switched off only Abnexa can open these pages. */
export default async function OrdersLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession();
  if (s.role !== "abnexa" && !(await showFishOrders())) redirect(await adminHref("/"));
  return children;
}
