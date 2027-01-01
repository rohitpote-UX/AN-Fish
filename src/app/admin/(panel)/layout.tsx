import { getTr } from "@/lib/adminLang";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { adminHref, requireAnySession, todayIST } from "@/lib/adminAuth";
import { showFishOrders } from "@/lib/siteSettings";
import { getLowStock } from "@/lib/lowStock";
import { logoutAction } from "../login/actions";
import { AdminShell, type NavGroup, type TabItem } from "./AdminShell";
import { shortBranch, branchColor } from "@/lib/branchName";

// Every page inside (panel) requires a valid session.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const tr = await getTr();
  const s = await requireAnySession();
  const isCounter = s.role === "counter";
  const isBranch = s.role === "branch_admin";
  const ordersOn = await showFishOrders();
  const [c] = isCounter || !ordersOn ? [[{ n: 0 }] as RowDataPacket[]] : await db().query<RowDataPacket[]>(
    isBranch ? "SELECT COUNT(*) n FROM orders WHERE status='new' AND branch_id=?" : "SELECT COUNT(*) n FROM orders WHERE status='new'",
    isBranch ? [s.branchId ?? 0] : [],
  );
  const newOrders = Number(c[0]?.n ?? 0);
  // New online khajur orders (head office only)
  let newKhajur = 0;
  if (s.role === "abnexa" || s.role === "super_admin") {
    try { const [k] = await db().query<RowDataPacket[]>("SELECT COUNT(*) n FROM khajur_orders WHERE status='new'"); newKhajur = Number(k[0]?.n ?? 0); } catch {}
  }
  // Stock alerts: branch manager = fish running low/out; head office = branches that have not entered today's stock
  let stockBadge = 0;
  try {
    if (isBranch && s.branchId) { const ls = await getLowStock(s.branchId); stockBadge = ls.low.length + ls.out.length; }
    else if (!isCounter) {
      const [m] = await db().query<RowDataPacket[]>("SELECT COUNT(*) n FROM branches b WHERE b.is_active=1 AND NOT EXISTS (SELECT 1 FROM stock_days sd WHERE sd.branch_id=b.id AND sd.day=? AND sd.price_per_kg>0)", [todayIST()]);
      stockBadge = Number(m[0]?.n ?? 0);
    }
  } catch { /* badges are optional */ }
  const [home, orders, accounts, wastage, ledger, reports, branchesHref, pos, bills, summary, settingsHref, dashboardHref, productsHref, usersHref, customersHref, expensesHref, purchasesHref, suppliersHref, cashHref, staffHref, transfersHref, fishHref, khajurHref, khajurProductsHref, khajurAccountsHref, booksHref, dailyHref, counterLoginHref] = await Promise.all([adminHref("/"), adminHref("/orders"), adminHref("/accounts"), adminHref("/wastage"), adminHref("/ledger"), adminHref("/reports"), adminHref("/branches"), adminHref("/pos"), adminHref("/bills"), adminHref("/stock-summary"), adminHref("/settings"), adminHref("/dashboard"), adminHref("/products"), adminHref("/users"), adminHref("/customers"), adminHref("/expenses"), adminHref("/purchases"), adminHref("/suppliers"), adminHref("/cash-closing"), adminHref("/staff"), adminHref("/transfers"), adminHref("/fish"), adminHref("/khajur"), adminHref("/khajur/products"), adminHref("/khajur/accounts"), adminHref("/books"), adminHref("/daily-stock"), adminHref("/counter-login")]);
  const inv: NavGroup = { title: tr("स्टॉक"), items: [
    { href: fishHref, label: tr("मासे व फोटो"), icon: "fish", match: "/fish" },
    { href: wastage, label: tr("वाया गेलेला माल"), icon: "wastage", match: "/wastage" },
    { href: transfersHref, label: tr("स्टॉक हस्तांतरण"), icon: "transfers", match: "/transfers" },
    { href: ledger, label: tr("स्टॉक नोंदवही"), icon: "ledger", match: "/ledger" },
  ] };

  // Fish orders stay out of the menu until Abnexa switches the section on.
  const orderItem = ordersOn ? [{ href: orders, label: tr("ऑर्डर्स"), icon: "orders" as const, badge: newOrders, match: "/orders" }] : [];

  const groups: NavGroup[] = isCounter
    ? [{ title: tr("काउंटर"), items: [
        { href: pos, label: tr("बिलिंग"), icon: "pos", match: "/pos" },
        { href: summary, label: tr("शिल्लक स्टॉक"), icon: "summary", match: "/stock-summary" },
        { href: bills, label: tr("आजची बिले"), icon: "bills", match: "/bills" },
      ] }]
    : isBranch
    ? [
        { title: tr("रोजचे काम"), items: [
          { href: home, label: tr("आजचा स्टॉक"), icon: "stock", badge: stockBadge, match: "/" },
          { href: pos, label: tr("बिलिंग (काउंटर)"), icon: "pos", match: "/pos" },
          ...orderItem,
          { href: bills, label: tr("बिले"), icon: "bills", match: "/bills" },
          { href: summary, label: tr("शिल्लक स्टॉक"), icon: "summary", match: "/stock-summary" },
        ] },
        { title: tr("हिशोब"), items: [
          { href: dashboardHref, label: tr("डॅशबोर्ड"), icon: "dashboard", match: "/dashboard" },
          { href: cashHref, label: tr("रोख बंद करणे"), icon: "cash", match: "/cash-closing" },
          { href: expensesHref, label: tr("खर्च"), icon: "expenses", match: "/expenses" },
          { href: purchasesHref, label: tr("खरेदी"), icon: "purchases", match: "/purchases" },
          { href: reports, label: tr("रिपोर्ट्स"), icon: "reports", match: "/reports" },
        ] },
        { title: tr("इतर"), items: [
          { href: counterLoginHref, label: tr("काउंटर लॉगिन"), icon: "accounts", match: "/counter-login" },
          { href: staffHref, label: tr("कर्मचारी"), icon: "staff", match: "/staff" },
          { href: customersHref, label: tr("ग्राहक"), icon: "customers", match: "/customers" },
          { href: settingsHref, label: tr("बिलिंग सेटिंग्ज"), icon: "settings", match: "/settings" },
        ] },
        inv,
      ]
    : [
        { title: tr("व्यवसाय"), items: [
          { href: home, label: tr("डॅशबोर्ड"), icon: "dashboard", match: "/" },
          { href: dailyHref, label: tr("रोजचा स्टॉक भरा"), icon: "stock", badge: stockBadge, match: "/daily-stock" },
          { href: branchesHref, label: tr("शाखा"), icon: "branches", match: "/branches" },
          ...orderItem,
          { href: summary, label: tr("शिल्लक स्टॉक"), icon: "summary", match: "/stock-summary" },
          { href: bills, label: tr("बिले"), icon: "bills", match: "/bills" },
          { href: reports, label: tr("रिपोर्ट्स"), icon: "reports", match: "/reports" },
          { href: booksHref, label: tr("हिशोब वह्या (CA)"), icon: "books", match: "/books" },
          { href: settingsHref, label: tr("बिलिंग सेटिंग्ज"), icon: "settings", match: "/settings" },
        ] },
        { title: tr("खजूर (मुख्य कार्यालय)"), items: [
          { href: khajurHref, label: tr("खजूर ऑर्डर्स"), icon: "khajur", badge: newKhajur, match: "/khajur" },
          { href: khajurProductsHref, label: tr("खजूर उत्पादने"), icon: "products", match: "/khajur/products" },
          { href: khajurAccountsHref, label: tr("खजूर हिशोब"), icon: "reports", match: "/khajur/accounts" },
        ] },
        { title: tr("व्यवस्थापन"), items: [
          { href: productsHref, label: tr("उत्पादने"), icon: "products", match: "/products" },
          { href: usersHref, label: tr("वापरकर्ते"), icon: "users", match: "/users" },
          { href: purchasesHref, label: tr("खरेदी"), icon: "purchases", match: "/purchases" },
          { href: cashHref, label: tr("रोख बंद करणे"), icon: "cash", match: "/cash-closing" },
          { href: expensesHref, label: tr("खर्च"), icon: "expenses", match: "/expenses" },
          { href: staffHref, label: tr("कर्मचारी"), icon: "staff", match: "/staff" },
          { href: customersHref, label: tr("ग्राहक"), icon: "customers", match: "/customers" },
        ] },
        inv,
        ...(s.role === "abnexa" ? [{ title: tr("प्रणाली"), items: [{ href: accounts, label: tr("खाती"), icon: "accounts" as const, match: "/accounts" }] }] : []),
      ];

  const tabs: TabItem[] = isCounter
    ? [
        { href: pos, label: tr("बिलिंग"), icon: "pos", match: "/pos" },
        { href: summary, label: tr("स्टॉक"), icon: "summary", match: "/stock-summary" },
        { href: bills, label: tr("बिले"), icon: "bills", match: "/bills" },
      ]
    : isBranch
    ? [
        { href: pos, label: tr("बिलिंग"), icon: "pos", match: "/pos" },
        { href: home, label: tr("स्टॉक"), icon: "stock", badge: stockBadge, match: "/" },
        { href: bills, label: tr("बिले"), icon: "bills", match: "/bills" },
        ...orderItem,
      ]
    : [
        { href: home, label: tr("डॅशबोर्ड"), icon: "dashboard", match: "/" },
        ...orderItem,
        { href: dailyHref, label: tr("स्टॉक भरा"), icon: "stock", badge: stockBadge, match: "/daily-stock" },
        { href: bills, label: tr("बिले"), icon: "bills", match: "/bills" },
      ];
  let branchLabel = tr("मुख्य कार्यालय");
  if (s.branchId) {
    const [bn] = await db().query<RowDataPacket[]>("SELECT name FROM branches WHERE id=?", [s.branchId]);
    branchLabel = shortBranch(bn[0]?.name) || branchLabel;
  }
  const roleLabel = s.role === "abnexa" ? "Abnexa" : s.role === "super_admin" ? tr("सुपर अ‍ॅडमिन") : isCounter ? tr("काउंटर") : tr("शाखा अ‍ॅडमिन");
  return (
    <AdminShell groups={groups} tabs={tabs} branchLabel={branchLabel} branchColor={branchColor(s.branchId)} newOrders={isCounter ? -1 : newOrders + newKhajur} roleLabel={roleLabel} userName={shortBranch(s.name.replace(/\s*\(Head\)$/i, ""))} homeHref={home} onLogout={logoutAction}>
      {children}
    </AdminShell>
  );
}
