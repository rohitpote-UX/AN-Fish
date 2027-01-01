"use client";

import { LangSwitch, useTr } from "@/components/admin/Lang";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal, Search as SearchIcon } from "lucide-react";
import { Toaster } from "@/components/admin/toast";
import { CommandPalette, OPEN_PALETTE } from "@/components/admin/CommandPalette";
import { OrderWatcher } from "@/components/admin/OrderWatcher";
import { InstallApp } from "@/components/admin/InstallApp";
import {
  ArrowLeftRight,
  Fish,
  Palmtree,
  BookOpenCheck,
  ChevronRight, ClipboardList, KeyRound, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen,
  PackageCheck, BarChart3, Banknote, Boxes, Building2, Contact, Receipt, Settings, Truck, UserCog, Users, Wallet, ShoppingCart, Store, Trash2, History, X, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard, branches: Store, stock: PackageCheck, orders: ClipboardList, accounts: KeyRound, wastage: Trash2, ledger: History, reports: BarChart3, pos: ShoppingCart, bills: Receipt, summary: PackageCheck, settings: Settings, products: Boxes, users: Users, customers: Contact, expenses: Wallet, purchases: Truck, suppliers: Building2, cash: Banknote, staff: UserCog, transfers: ArrowLeftRight, fish: Fish, khajur: Palmtree, books: BookOpenCheck,
};

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; match: string };
export type NavGroup = { title: string; items: NavItem[] };

const CRUMBS: Record<string, string> = {
  dashboard: "डॅशबोर्ड", purchases: "खरेदी", suppliers: "पुरवठादार", "cash-closing": "रोख बंद करणे", staff: "कर्मचारी", products: "उत्पादने", users: "वापरकर्ते", customers: "ग्राहक", expenses: "खर्च", "stock-summary": "शिल्लक स्टॉक", "daily-stock": "रोजचा स्टॉक भरा", "counter-login": "काउंटर लॉगिन", settings: "बिलिंग सेटिंग्ज", transfers: "स्टॉक हस्तांतरण", fish: "मासे व फोटो", khajur: "खजूर", books: "हिशोब वह्या",
  orders: "ऑर्डर्स", pos: "बिलिंग", bills: "बिले", reports: "रिपोर्ट्स", wastage: "वाया गेलेला माल", ledger: "स्टॉक नोंदवही", branches: "शाखा", new: "नवीन शाखा", accounts: "खाती", login: "लॉगिन",
};

function Brand({ collapsed }: { collapsed: boolean }) {
  const tr = useTr();
  return (
    <div className="flex items-center gap-3 overflow-hidden">
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
        <Image src="/brand/an-fish-logo-badge.webp" alt="AN Fish World" width={40} height={40} className="size-full object-contain p-0.5" />
      </span>
      {!collapsed && (
        <span className="leading-tight">
          <span className="block text-[15px] font-extrabold text-white">AN FISH WORLD</span>
          <span className="block text-[11px] font-semibold text-[#5EEAD4]">{tr("व्यवस्थापन पॅनेल")}</span>
        </span>
      )}
    </div>
  );
}

export type TabItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; match: string };

export function AdminShell({ groups, tabs, roleLabel, userName, branchLabel, branchColor, homeHref, newOrders, onLogout, children }: {
  groups: NavGroup[]; tabs: TabItem[]; roleLabel: string; userName: string; branchLabel: string; branchColor: string; homeHref: string;
  newOrders: number; onLogout: () => Promise<void>; children: React.ReactNode;
}) {
  const tr = useTr();
  const pathname = usePathname() || "/";
  const path = pathname.replace(/^\/admin(?=\/|$)/, "") || "/";
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    try { if (localStorage.getItem("anf_sidebar") === "1") setCollapsed(true); } catch { /* ignore */ }
  }, []);
  useEffect(() => { setDrawer(false); setMenu(false); }, [pathname]);
  // While the phone menu is open only the menu scrolls; the page behind stays where it was.
  useEffect(() => {
    if (!drawer) return;
    const root = document.documentElement, before = root.style.overflow;
    root.style.overflow = "hidden";
    const wide = window.matchMedia("(min-width: 1024px)");
    const close = () => { if (wide.matches) setDrawer(false); }; // phone turned sideways: the menu is hidden there
    wide.addEventListener("change", close);
    return () => { root.style.overflow = before; wide.removeEventListener("change", close); };
  }, [drawer]);

  const toggle = () => {
    setCollapsed((v) => {
      try { localStorage.setItem("anf_sidebar", v ? "0" : "1"); } catch { /* ignore */ }
      return !v;
    });
  };

  const hit = (m: string) => (m === "/" ? path === "/" : path === m || path.startsWith(m + "/"));
  const allItems = groups.flatMap((g) => g.items);
  // the most specific menu item wins (e.g. /khajur/products lights up «खजूर उत्पादने», not «खजूर ऑर्डर्स»)
  const active = (i: NavItem) => hit(i.match) && !allItems.some((o) => o.match.length > i.match.length && o.match.startsWith(i.match) && hit(o.match));
  const segs = path.split("/").filter(Boolean);
  const crumbs = segs.map((s, i) => ({ label: CRUMBS[s] ?? (/^\d+$/.test(s) ? tr("तपशील") : s), last: i === segs.length - 1 }));
  const pageTitle = groups.flatMap((g) => g.items).find(active)?.label ?? crumbs.at(-1)?.label ?? "";

  const nav = (isCollapsed: boolean) => (
    <div className="relative min-h-0 flex-1"><nav className="h-full space-y-6 overflow-y-auto overscroll-contain px-3 pb-12 pt-5">
      {groups.map((g) => (
        <div key={g.title}>
          {!isCollapsed && <p className="mb-2 px-3 text-[11px] font-bold tracking-wide text-white/40">{tr(g.title)}</p>}
          <ul className="space-y-1">
            {g.items.map((i) => {
              const Icon = ICONS[i.icon];
              const on = active(i);
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    title={isCollapsed ? tr(i.label) : undefined}
                    className={`relative flex !min-h-0 h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold transition ${on ? "bg-[#0EA5A0]/20 text-white" : "text-white/70 hover:bg-white/8 hover:text-white"} ${isCollapsed ? "justify-center" : ""}`}
                  >
                    {on && <span className="absolute left-0 top-2 h-7 w-1 rounded-r bg-[#0EA5A0]" />}
                    <Icon className="size-[19px] shrink-0" />
                    {!isCollapsed && <span className="flex-1 truncate">{tr(i.label)}</span>}
                    {!!i.badge && (
                      <span className={`grid min-w-5 place-items-center rounded-full bg-amber-400 px-1.5 text-xs font-extrabold text-[#071D2B] ${isCollapsed ? "absolute right-1 top-1" : ""}`}>{i.badge}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#071D2B] to-transparent" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA] font-[Baloo_2,sans-serif] text-[#172B3A]">
      {/* Desktop sidebar */}
      <aside className={`print:hidden fixed inset-y-0 left-0 z-30 hidden flex-col pb-[var(--sab)] pt-[var(--sat)] bg-[#071D2B] transition-[width] duration-200 lg:flex ${collapsed ? "w-[76px]" : "w-[256px]"}`}>
        <div className="flex h-16 items-center border-b border-white/10 px-4"><Link href={homeHref}><Brand collapsed={collapsed} /></Link></div>
        {nav(collapsed)}
        <button onClick={toggle} className="m-3 flex !min-h-0 h-10 items-center justify-center gap-2 rounded-xl text-sm font-bold text-white/60 hover:bg-white/8 hover:text-white" aria-label="Toggle sidebar">
          {collapsed ? <PanelLeftOpen className="size-5" /> : <><PanelLeftClose className="size-5" />{" "}{tr("लहान करा")}</>}
        </button>
      </aside>

      {/* Mobile drawer */}
      {drawer && <div className="fixed inset-0 z-40 touch-none bg-black/50 lg:hidden" onClick={() => setDrawer(false)} />}
      <aside className={`print:hidden fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col pb-[var(--sab)] pt-[var(--sat)] bg-[#071D2B] transition-transform duration-200 lg:hidden ${drawer ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-16 shrink-0 touch-none items-center justify-between border-b border-white/10 px-4">
          <Brand collapsed={false} />
          <button onClick={() => setDrawer(false)} aria-label="Close menu" className="grid size-10 place-items-center rounded-lg text-white/70 hover:bg-white/10"><X className="size-5" /></button>
        </div>
        {nav(false)}
      </aside>

      <div className={`transition-[padding] duration-200 print:!pl-0 ${collapsed ? "lg:pl-[76px]" : "lg:pl-[256px]"}`}>
        <header className="print:hidden sticky top-0 z-20 flex h-[calc(4rem+var(--sat))] items-center pt-[var(--sat)] gap-3 border-b border-[#172B3A]/8 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button onClick={() => setDrawer(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-lg hover:bg-[#172B3A]/5 lg:hidden"><Menu className="size-5" /></button>
          <ol className="flex min-w-0 items-center gap-1.5 text-sm">
            <li><Link href={homeHref} className="font-semibold text-[#7A8794] hover:text-[#0EA5A0]">{tr("मुख्य पान")}</Link></li>
            {crumbs.map((c, i) => (
              <li key={i} className="flex min-w-0 items-center gap-1.5">
                <ChevronRight className="size-4 shrink-0 text-[#7A8794]/60" />
                <span className={`truncate ${c.last ? "font-bold" : "font-semibold text-[#7A8794]"}`}>{tr(c.label)}</span>
              </li>
            ))}
          </ol>
          <button onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE))} className="ml-auto flex !min-h-0 h-10 items-center gap-2 rounded-xl px-2.5 text-sm font-semibold text-[#7A8794] ring-1 ring-[#172B3A]/10 hover:ring-[#0EA5A0] sm:w-60 sm:px-3" aria-label={tr("शोधा (Ctrl+K)")}>
            <SearchIcon className="size-4.5 shrink-0" /><span className="hidden flex-1 text-left sm:block">{tr("शोधा…")}</span><kbd className="hidden rounded bg-[#172B3A]/6 px-1.5 text-[10px] font-bold sm:block">Ctrl K</kbd>
          </button>
          <LangSwitch />
          <div className="relative">
            <button onClick={() => setMenu((v) => !v)} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-[#172B3A]/5" aria-haspopup="menu" aria-expanded={menu} aria-label={tr("खाते")}>
              <span className="relative grid size-9 place-items-center rounded-full text-white shadow-sm" style={{ background: branchColor }}>
                <Store className="size-4.5" />
                <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-[#16A36A] ring-2 ring-white" title={tr("ऑनलाइन")} />
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block max-w-[200px] truncate text-sm font-bold">{tr(branchLabel)}</span>
                <span className="block text-[11px] font-semibold" style={{ color: branchColor }}>{roleLabel}</span>
              </span>
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                <div role="menu" className="absolute right-0 z-20 mt-2 w-56 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-[#172B3A]/10">
                  <div className="border-b border-[#172B3A]/8 px-3 py-2.5">
                    <p className="flex items-center gap-2 truncate text-sm font-bold"><span className="size-2.5 shrink-0 rounded-full" style={{ background: branchColor }} />{tr(branchLabel)}</p>
                    <p className="mt-0.5 truncate text-xs font-semibold text-[#7A8794]">{userName} · {roleLabel}</p>
                  </div>
                  <InstallApp className="mt-1 w-full justify-center" />
                  <form action={onLogout}>
                    <button role="menuitem" className="mt-1 flex !min-h-0 h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-bold text-[#DC5252] hover:bg-[#DC5252]/8"><LogOut className="size-4" />{" "}{tr("लॉगआउट")}</button>
                  </form>
                </div>
              </>
            )}
          </div>
        </header>
        <main className={`min-w-0 max-w-full px-4 py-6 sm:px-6 print:p-0 ${tabs.length ? "pb-[calc(7rem+var(--sab))] lg:pb-6" : ""}`}>
          <h1 className="sr-only">{tr(pageTitle)}</h1>
          <div key={path} className="anf-in">{children}</div>
        </main>
      </div>

      {/* Phone bottom tab bar */}
      {tabs.length > 0 && (
        <nav aria-label={tr("मुख्य")} className="print:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#172B3A]/8 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          <ul className="mx-auto flex max-w-lg">
            {tabs.map((t) => {
              const Icon = ICONS[t.icon]; const on = hit(t.match) && !tabs.some((o) => o.match.length > t.match.length && o.match.startsWith(t.match) && hit(o.match));
              return (
                <li key={t.href} className="flex-1">
                  <Link href={t.href} className={`relative flex !min-h-0 h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold ${on ? "text-[#0EA5A0]" : "text-[#7A8794]"}`}>
                    {on && <span className="absolute top-0 h-1 w-10 rounded-b-full bg-[#0EA5A0]" />}
                    <span className={`grid h-8 w-12 place-items-center rounded-full transition ${on ? "bg-[#0EA5A0]/12" : ""}`}><Icon className="size-5" /></span>
                    <span className="truncate">{tr(t.label)}</span>
                    {!!t.badge && <span className="absolute right-[calc(50%-1.6rem)] top-1.5 grid min-w-5 place-items-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-[#071D2B]">{t.badge}</span>}
                  </Link>
                </li>
              );
            })}
            <li className="flex-1">
              <button onClick={() => setDrawer(true)} className="flex !min-h-0 h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-bold text-[#7A8794]">
                <span className="grid h-8 w-12 place-items-center rounded-full"><MoreHorizontal className="size-5" /></span>{tr("अधिक")}
              </button>
            </li>
          </ul>
        </nav>
      )}

      <Toaster />
      <CommandPalette pages={groups.flatMap((g) => g.items.map((i) => ({ href: i.href, label: i.label, group: g.title })))} />
      {newOrders >= 0 && <OrderWatcher initial={newOrders} />}
    </div>
  );
}
