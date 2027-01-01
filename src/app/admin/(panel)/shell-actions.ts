"use server";

import { getTr } from "@/lib/adminLang";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { adminHref, todayIST } from "@/lib/adminAuth";
import { showFishOrders } from "@/lib/siteSettings";
import { shortBranch } from "@/lib/branchName";

/** New web orders (+ new khajur orders for head office) — polled by the shell to ring the bell. */
export async function newOrderCount(): Promise<number> {
  const s = await getSession();
  if (!s || s.role === "counter") return 0;
  const isBranch = s.role === "branch_admin";
  const [r] = !(await showFishOrders()) ? [[{ n: 0 }] as RowDataPacket[]] : await db().query<RowDataPacket[]>(
    isBranch ? "SELECT COUNT(*) n FROM orders WHERE status='new' AND branch_id=?" : "SELECT COUNT(*) n FROM orders WHERE status='new'",
    isBranch ? [s.branchId ?? 0] : [],
  );
  let n = Number(r[0]?.n ?? 0);
  if (!isBranch) {
    try { const [k] = await db().query<RowDataPacket[]>("SELECT COUNT(*) n FROM khajur_orders WHERE status='new'"); n += Number(k[0]?.n ?? 0); } catch { /* table may not exist yet */ }
  }
  return n;
}

export type Hit = { kind: "fish" | "bill" | "customer" | "order"; title: string; sub: string; href: string };

/** Ctrl+K search: fish, bills (by number), customers (name / mobile) and orders (#id) — limited to the user's branch. */
export async function quickSearch(q: string): Promise<Hit[]> {
  const tr = await getTr();
  const s = await getSession();
  const term = String(q ?? "").trim().slice(0, 60);
  if (!s || term.length < 2) return [];
  const isCounter = s.role === "counter";
  const own = s.role === "branch_admin" || isCounter;
  const bid = s.branchId ?? 0;
  const like = `%${term}%`;
  const hits: Hit[] = [];

  const [fish] = await db().query<RowDataPacket[]>(
    "SELECT id, name_mr, name_en FROM fish_items WHERE is_active=1 AND (name_mr LIKE ? OR name_en LIKE ?) ORDER BY sort_order LIMIT 5", [like, like]);
  const fishHref = await adminHref(isCounter ? "/pos" : own ? "/" : "/products");
  for (const f of fish) hits.push({ kind: "fish", title: String(f.name_mr), sub: String(f.name_en ?? ""), href: fishHref });

  const [bills] = await db().query<RowDataPacket[]>(
    `SELECT b.bill_no, DATE_FORMAT(b.bill_day,'%Y-%m-%d') d, b.total, b.customer_name, br.name branch FROM bills b JOIN branches br ON br.id=b.branch_id
     WHERE (b.bill_no LIKE ? OR b.customer_phone LIKE ? OR b.customer_name LIKE ?) ${own ? "AND b.branch_id=?" : ""} ${isCounter ? "AND b.bill_day=?" : ""}
     ORDER BY b.id DESC LIMIT 5`,
    [like, like, like, ...(own ? [bid] : []), ...(isCounter ? [todayIST()] : [])]);
  const billsBase = await adminHref("/bills");
  for (const b of bills) hits.push({ kind: "bill", title: tr("बिल {0}", b.bill_no), sub: `${String(b.d).split("-").reverse().join("/")} · ₹${Number(b.total).toLocaleString("en-IN")}${b.customer_name ? ` · ${b.customer_name}` : ""}${own ? "" : ` · ${shortBranch(b.branch)}`}`, href: `${billsBase}?day=${b.d}` });

  if (!isCounter) {
    const [cust] = await db().query<RowDataPacket[]>(
      `SELECT customer_phone phone, MAX(customer_name) name, COUNT(*) n FROM (
         SELECT customer_phone, customer_name, branch_id FROM orders WHERE customer_phone IS NOT NULL AND customer_phone<>''
         UNION ALL SELECT customer_phone, customer_name, branch_id FROM bills WHERE customer_phone IS NOT NULL AND customer_phone<>'' AND is_void=0
       ) x WHERE (customer_phone LIKE ? OR customer_name LIKE ?) ${own ? "AND branch_id=?" : ""} GROUP BY customer_phone LIMIT 5`,
      [like, like, ...(own ? [bid] : [])]);
    const custBase = await adminHref("/customers");
    for (const c of cust) hits.push({ kind: "customer", title: String(c.name || c.phone), sub: tr("{0} · {1} वेळा", c.phone, c.n), href: `${custBase}?q=${encodeURIComponent(String(c.phone))}` });

    const idq = term.replace(/^#/, "");
    if (/^\d{1,9}$/.test(idq) && (await showFishOrders())) {
      const [ords] = await db().query<RowDataPacket[]>(`SELECT id, customer_name, total FROM orders WHERE id=? ${own ? "AND branch_id=?" : ""}`, [Number(idq), ...(own ? [bid] : [])]);
      const ordBase = await adminHref("/orders");
      for (const o of ords) hits.push({ kind: "order", title: tr("ऑर्डर #{0}", o.id), sub: `${o.customer_name ?? ""} · ₹${Number(o.total).toLocaleString("en-IN")}`, href: `${ordBase}/${o.id}` });
    }
  }
  return hits;
}
