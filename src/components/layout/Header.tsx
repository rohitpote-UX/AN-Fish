"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, Phone, MapPin, Globe, Menu, X, MessageCircle, ArrowRight, Check } from "lucide-react";
import { PLACEHOLDERS } from "@/data/placeholders";
import { useScrollStore } from "@/store/scroll";
import { useNearestStore } from "./NearestStore";

interface NavLinkItem {
  href: string;
  labelMr: string;
  labelEn: string;
  labelHi: string;
  /** Page to open when the #anchor is not on the current page (otherwise: home page + anchor). */
  page?: string;
  /** Other section ids on the home page that mean the same thing (e.g. #todays-catch for #signature). */
  alt?: string[];
}

const NAV_LINKS: NavLinkItem[] = [
  { href: "#home", labelMr: "मुख्यपृष्ठ", labelEn: "Home", labelHi: "होम", page: "/" },
  { href: "#signature", labelMr: "खासियत", labelEn: "Signature", labelHi: "खासियत", alt: ["todays-catch"], page: "/catch" },
  { href: "#about", labelMr: "आमच्याबद्दल", labelEn: "About", labelHi: "हमारे बारे में", page: "/about" },
  { href: "#menu", labelMr: "मेनू", labelEn: "Menu", labelHi: "मेनू", page: "/catch" },
  { href: "/khajur", labelMr: "खजूर", labelEn: "Dates", labelHi: "खजूर" },
  { href: "#services", labelMr: "का निवडाल?", labelEn: "Why Us", labelHi: "हमें क्यों चुनें?" },
  { href: "#gallery", labelMr: "गॅलरी", labelEn: "Gallery", labelHi: "गैलरी" },
  { href: "#masale", labelMr: "मसाले", labelEn: "Masalas", labelHi: "मसाले" },
  { href: "#contact", labelMr: "संपर्क", labelEn: "Contact", labelHi: "संपर्क", page: "/contact" },
];

/** First element on this page that matches the link's anchor (or one of its aliases). */
function findSection(link: NavLinkItem): HTMLElement | null {
  if (!link.href.startsWith("#")) return null;
  const ids = [link.href.slice(1), ...(link.alt ?? [])];
  for (const id of ids) {
    const el = document.getElementById(id);
    if (el) return el;
  }
  return null;
}

export const LANGUAGES = [
  { code: "mr", label: "मराठी", name: "मराठी (Default)", shortName: "मराठी" },
  { code: "en", label: "English", name: "English (Second)", shortName: "English" },
  { code: "hi", label: "हिंदी", name: "हिंदी (Tertiary)", shortName: "हिंदी" },
] as const;

export function Header() {
  const locale = useLocale();
  const isMarathi = locale === "mr";
  const router = useRouter();
  const pathname = usePathname();

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  // Close the language menu on outside click / Escape
  useEffect(() => {
    if (!langOpen) return;
    const onDown = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setLangOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [langOpen]);
  const [activeId, setActiveId] = useState<string>("home");
  const mobileDrawerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    useScrollStore.getState().setMenuOpen(mobileMenuOpen);
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
      useScrollStore.getState().setMenuOpen(false);
    };
  }, [mobileMenuOpen]);


  const { findNearest, sheet: nearestSheet } = useNearestStore();

  /**
   * Robust nav: scroll to the section if it is on this page; otherwise open the
   * link's own page (e.g. Menu -> /catch), or the home page at that anchor.
   */
  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, link: NavLinkItem) => {
    if (!link.href.startsWith("#")) {
      setMobileMenuOpen(false);
      return;
    }
    e.preventDefault();
    setMobileMenuOpen(false);
    const el = findSection(link);
    if (el) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      return;
    }
    if (pathname === "/") {
      // section no longer on the home page -> its dedicated page, else just go to top
      if (link.page && link.page !== "/") router.push(link.page);
      else window.scrollTo({ top: 0 });
      return;
    }
    router.push(link.page ?? `/${link.href}`);
  };

  /** Real URL for the href attribute (works without JS / in new tabs). */
  const linkUrl = (link: NavLinkItem) =>
    link.href.startsWith("/") ? `/${locale}${link.href}` : link.page && pathname !== "/" ? `/${locale}${link.page === "/" ? "" : link.page}` : `/${locale}/${link.href}`;

  // Scroll-spy: highlight the menu link of the section currently in view
  useEffect(() => {
    const ids = NAV_LINKS.filter((l) => l.href.startsWith("#")).flatMap((l) => [l.href.slice(1), ...(l.alt ?? [])]);
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const owner = NAV_LINKS.find((l) => l.href.slice(1) === e.target.id || l.alt?.includes(e.target.id));
          setActiveId(owner ? owner.href.slice(1) : e.target.id);
        });
      },
      { rootMargin: "-35% 0px -60% 0px", threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  const phoneTel = PLACEHOLDERS.CONTACT_PHONE.replace(/[^0-9+]/g, "");
  const cleanPhone = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || PLACEHOLDERS.WHATSAPP_NUMBER).replace(
    /[^0-9]/g,
    ""
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50 transition-all duration-300">
      
      {/* 1. Top Utility Info Bar (Hotel Atithi Karad Pattern) */}
      <div
        className={`bg-[#071A24] text-white/80 transition-all duration-300 border-b border-white/10 ${
          isScrolled ? "h-0 opacity-0 overflow-hidden py-0 border-transparent" : "h-9 opacity-100 py-1"
        }`}
      >
        <div className="w-full px-4 sm:px-6 lg:px-8 flex h-full items-center justify-between text-[13px] font-medium">
          
          {/* Operating Hours */}
          <div className="flex items-center gap-2 text-white/90">
            <Clock className="w-3.5 h-3.5 text-[#0A9AD9] shrink-0" />
            <span className="truncate">
              {isMarathi
                ? "सकाळी ७:०० – १:०० • संध्या. ४:३० – ९:००"
                : locale === "hi"
                ? "सुबह ७:०० – १:०० • शाम ४:३० – ९:००"
                : "7:00 AM – 1:00 PM • 4:30 PM – 9:00 PM"}
              <span className="hidden sm:inline">
                {isMarathi ? " · सोमवार – रविवार" : locale === "hi" ? " · सोमवार – रविवार" : " · Mon – Sun"}
              </span>
            </span>
          </div>

          {/* Right Utility: Phone + Location + Language */}
          <div className="flex items-center gap-4 sm:gap-6">
            <a
              href={`tel:${phoneTel}`}
              className="hidden md:flex items-center gap-1.5 hover:text-[#0A9AD9] transition-colors tabular-nums"
            >
              <Phone className="w-3.5 h-3.5 text-[#0A9AD9]" />
              <span>{PLACEHOLDERS.CONTACT_PHONE}</span>
            </a>

            <span className="hidden md:inline-block h-3 w-px bg-white/20" />

            <div className="hidden sm:flex items-center gap-1.5 text-white/75">
              <MapPin className="w-3.5 h-3.5 text-[#0A9AD9]" />
              <span>{locale === "en" ? "Karad, Dist. Satara" : locale === "hi" ? "कराड, जि. सातारा" : "कराड, जि. सातारा"}</span>
            </div>
          </div>

        </div>
      </div>

      {/* 2. Main Sticky Navigation Bar (AN Fish Frosted Header) */}
      <div
        className={`relative w-full transition-all duration-300 ${
          isScrolled
            ? "bg-white/95 backdrop-blur-md shadow-md py-1.5 border-b border-[#071A24]/10 text-[#071A24]"
            : "bg-white/90 backdrop-blur-sm py-2.5 border-b border-[#071A24]/05 text-[#071A24]"
        }`}
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#0A9AD9]/40 to-transparent" />
        <div className="w-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          
          {/* Logo & Brand Emblem */}
          <a
            href={`/${locale}`}
            onClick={(e) => handleNavClick(e, NAV_LINKS[0])}
            className="flex shrink-0 min-h-11 items-center gap-2.5 sm:gap-3 group focus:outline-none select-none whitespace-nowrap"
            aria-label="AN Fish World Karad Home"
          >
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden bg-white shadow-xs border border-[#071A24]/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300 ring-2 ring-[#0A9AD9]/25 group-hover:ring-[#0A9AD9] shrink-0">
              <Image
                src="/brand/an-fish-logo-badge.webp"
                alt="AN Fish World Official Emblem"
                width={44}
                height={44}
                priority
                className="w-full h-full object-contain p-0.5"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-sm sm:text-base font-extrabold tracking-tight block leading-tight font-latin-display text-[#071A24] group-hover:text-[#0A9AD9] transition-colors">
                AN FISH WORLD
              </span>
              <span className={`text-[13px] sm:text-[0.8rem] text-[#0A9AD9] font-bold block leading-none font-marathi-display ${locale === "en" ? "tracking-wider uppercase" : ""}`}>
                {locale === "mr" ? "कराडची लाडकी मासोळी" : locale === "hi" ? "कराड की चहेती मछली" : "Karad's Fresh Seafood"}
              </span>
            </div>
          </a>

          {/* Desktop Nav Links (Hotel Atithi Karad Style) */}
          <nav aria-label="Primary" className="hidden xl:flex items-center gap-0.5">
            {NAV_LINKS.map((link) => {
              const id = link.href.replace("#", "");
              // scroll-spy only applies on the home page (sections exist there)
              const active = pathname === "/" && activeId === id;
              if (link.href === "/khajur") {
                const here = pathname === "/khajur";
                return (
                  <a
                    key={link.href}
                    href={linkUrl(link)}
                    onClick={(e) => handleNavClick(e, link)}
                    aria-current={here ? "page" : undefined}
                    className={`anf-khajur group relative mx-1 inline-flex !min-h-[34px] items-center gap-1.5 overflow-hidden rounded-full bg-gradient-to-r from-[#6B3410] via-[#A0601C] to-[#D6A54E] py-0.5 pl-[3px] pr-2.5 font-marathi-display text-[0.88rem] font-bold leading-none text-[#FFF6E5] shadow-[0_8px_20px_-8px_rgba(160,96,28,0.75)] ring-1 ring-[#F3D59B]/70 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-8px_rgba(160,96,28,0.9)] ${here ? "ring-2 ring-[#FBBF24]" : ""}`}
                  >
                    <span className="relative flex size-[28px] shrink-0 items-center justify-center rounded-full bg-[#FFF4DF] shadow-inner transition-transform duration-300 group-hover:rotate-[-12deg]">
                      <DateFruitIcon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="relative">{locale === "mr" ? link.labelMr : locale === "hi" ? link.labelHi : link.labelEn}</span>
                    <span aria-hidden="true" className="relative text-[0.62rem] text-[#FDE7B0]">✦</span>
                    <span aria-hidden="true" className="anf-khajur-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                  </a>
                );
              }
              return (
                <a
                  key={link.href}
                  href={linkUrl(link)}
                  onClick={(e) => handleNavClick(e, link)}
                  aria-current={active || pathname === link.href || pathname === link.page ? "page" : undefined}
                  className={`relative inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 py-2 font-marathi-display text-[0.92rem] font-semibold leading-none transition-colors duration-200 ${
                    link.href === "/khajur"
                      ? `mx-0.5 bg-[#B7791F]/12 text-[#8A5A12] ring-1 ring-[#B7791F]/30 hover:bg-[#B7791F] hover:text-white ${pathname === "/khajur" ? "!bg-[#B7791F] !text-white" : ""}`
                      : active ? "text-[#0A7FB8]" : "text-[#071A24]/80 hover:text-[#071A24]"
                  } group`}
                >
                  <span className="relative">
                    {locale === "mr" ? link.labelMr : locale === "hi" ? link.labelHi : link.labelEn}
                  </span>
                  {/* hover hint: thin underline that grows from the centre */}
                  {!active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1.5 left-1/2 h-[2px] w-0 -translate-x-1/2 rounded-full bg-[#071A24]/25 transition-all duration-300 group-hover:w-[calc(100%-1.5rem)]"
                    />
                  )}
                  {/* active: brand underline that glides between links */}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      aria-hidden="true"
                      className="absolute bottom-1 left-3 right-3 h-[3px] rounded-full bg-gradient-to-r from-[#0A9AD9] to-[#0A6FA8] shadow-[0_2px_8px_rgba(10,154,217,0.45)]"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Right Action: Single Language Dropdown + Order Button + Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Language: globe icon button -> small menu */}
            <div className="relative hidden lg:block" ref={langRef}>
              <button
                type="button"
                onClick={() => setLangOpen((v) => !v)}
                aria-expanded={langOpen}
                aria-haspopup="listbox"
                aria-label="Select Language (मराठी, English, हिंदी)"
                className={`group inline-flex !min-h-0 h-10 items-center gap-1.5 rounded-full border bg-white/80 pl-1 pr-3 backdrop-blur transition-all duration-200 cursor-pointer hover:border-[#0A9AD9]/50 hover:bg-white hover:shadow-[0_6px_16px_-8px_rgba(7,26,36,0.35)] ${
                  langOpen ? "border-[#0A9AD9]/60 bg-white" : "border-[#071A24]/10"
                }`}
              >
                <span
                  className={`grid size-8 place-items-center rounded-full transition-colors ${
                    langOpen ? "bg-[#0A9AD9] text-white" : "bg-[#0A9AD9]/10 text-[#0A9AD9] group-hover:bg-[#0A9AD9] group-hover:text-white"
                  }`}
                >
                  <Globe className="h-4 w-4" />
                </span>
                <span className="text-[0.8125rem] font-bold text-[#071A24]/80">
                  {locale === "mr" ? "मराठी" : locale === "hi" ? "हिंदी" : "EN"}
                </span>
              </button>
              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    role="listbox"
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full z-50 mt-2.5 w-52 origin-top-right rounded-2xl border border-[#071A24]/8 bg-white p-1.5 shadow-[0_24px_48px_-16px_rgba(7,26,36,0.35)]"
                  >
                    {LANGUAGES.map((lang) => {
                      const isSelected = locale === lang.code;
                      const badge = lang.code === "mr" ? "म" : lang.code === "hi" ? "हि" : "En";
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setLangOpen(false);
                            if (!isSelected) router.replace(pathname, { locale: lang.code });
                          }}
                          className={`flex w-full min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 text-left text-[0.9375rem] font-bold transition-colors cursor-pointer ${
                            isSelected ? "bg-[#0A9AD9]/10 text-[#0A7FB8]" : "text-[#071A24] hover:bg-[#F3F7FA]"
                          }`}
                        >
                          <span
                            className={`grid size-8 shrink-0 place-items-center rounded-full text-[0.8125rem] ${
                              isSelected ? "bg-[#0A9AD9] text-white" : "bg-[#071A24]/6 text-[#071A24]/70"
                            }`}
                          >
                            {badge}
                          </span>
                          <span className="flex-1">{lang.code === "mr" ? "मराठी" : lang.code === "hi" ? "हिंदी" : "English"}</span>
                          {isSelected && <Check className="h-4 w-4 text-[#0A9AD9]" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Primary CTA: find the nearest store (visit-or-call; no online fish orders) */}
            <button
              type="button"
              onClick={findNearest}
              aria-haspopup="dialog"
              className="anf-cta group relative hidden min-[480px]:inline-flex !min-h-0 h-10 shrink-0 items-center overflow-hidden rounded-full p-[1.5px] shadow-[0_10px_22px_-12px_rgba(7,26,36,0.8)] transition-all duration-300 cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_26px_-12px_rgba(10,124,184,0.9)] active:translate-y-0 active:scale-[0.98]"
            >
              {/* thin rotating glow border */}
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,#6EC6F0_70deg,#FBBF24_120deg,transparent_180deg,transparent_360deg)] opacity-90 motion-safe:animate-[spin_4s_linear_infinite]"
              />
              <span className="relative flex h-full items-center gap-2 rounded-full bg-gradient-to-r from-[#071A24] via-[#0A2A3F] to-[#0B3A57] pl-1 pr-3.5 text-white ring-1 ring-white/10">
                <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#14A6E6] to-[#0A6FA8]">
                  <span aria-hidden="true" className="absolute inset-0 rounded-full ring-1 ring-[#6EC6F0]/70 motion-safe:animate-ping [animation-duration:2.4s]" />
                  <MapPin className="relative h-3.5 w-3.5" />
                </span>
                <span className="whitespace-nowrap text-[0.875rem] font-bold tracking-wide">
                  {locale === "mr" ? "जवळचे दालन शोधा" : locale === "hi" ? "नज़दीकी शाखा खोजें" : "Find a Store"}
                </span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-[#FBBF24] transition-transform duration-300 group-hover:translate-x-0.5" />
                <span aria-hidden="true" className="anf-khajur-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/15 to-transparent" />
              </span>
            </button>

            {/* Mobile Hamburger Toggle Button */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              className="xl:hidden grid size-11 place-items-center rounded-xl border border-[#071A24]/15 text-[#071A24] hover:text-[#0A9AD9] hover:border-[#0A9AD9] transition-colors cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* 3. Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-55 xl:hidden"
            />

            <motion.div
              ref={mobileDrawerRef}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed top-0 right-0 bottom-0 w-80 max-w-[85vw] bg-[#071A24] text-white z-60 xl:hidden shadow-2xl flex flex-col justify-between p-6 overflow-y-auto"
            >
              <div>
                {/* Drawer Header */}
                <div className="flex items-center justify-between pb-5 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-white p-0.5 shrink-0">
                      <Image
                        src="/brand/an-fish-logo-badge.webp"
                        alt="AN Fish Logo"
                        width={36}
                        height={36}
                      />
                    </div>
                    <div>
                      <span className="text-sm font-bold block leading-none">AN FISH WORLD</span>
                      <span className="text-[13px] text-[#6EC6F0]">{locale === "en" ? "Karad, Maharashtra" : "कराड, महाराष्ट्र"}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="grid size-11 place-items-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Mobile Navigation Links */}
                <nav className="py-6 space-y-1">
                  {NAV_LINKS.map((link) => (
                    <a
                      key={link.href}
                      href={linkUrl(link)}
                      onClick={(e) => handleNavClick(e, link)}
                      className={`flex min-h-11 items-center px-4 py-3 rounded-xl text-base font-semibold font-marathi-display transition-colors ${link.href === "/khajur" ? "bg-gradient-to-r from-[#6B3410] via-[#A0601C] to-[#D6A54E] text-[#FFF6E5] ring-1 ring-[#F3D59B]/60 anf-khajur relative gap-3 overflow-hidden !pl-2 shadow-[0_8px_20px_-10px_rgba(214,165,78,0.8)]" : "text-white/90 hover:text-[#6EC6F0] hover:bg-white/5"}`}
                    >
                      {link.href === "/khajur" && (
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FFF4DF] shadow-inner">
                          <DateFruitIcon className="h-6 w-6" />
                        </span>
                      )}
                      <span className="relative">{locale === "mr" ? link.labelMr : locale === "hi" ? link.labelHi : link.labelEn}</span>
                      {link.href === "/khajur" && (
                        <>
                          <span aria-hidden="true" className="relative ml-auto text-[#FDE7B0]">✦</span>
                          <span aria-hidden="true" className="anf-khajur-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                        </>
                      )}
                    </a>
                  ))}
                </nav>
              </div>

              {/* Drawer Bottom Actions: 3-Language Selector */}
              <div className="space-y-4 pt-6 border-t border-white/10">
                <div>
                  <span className="text-[12px] font-bold text-white/60 uppercase tracking-widest block mb-2 px-1">
                    भाषा निवडा / SELECT LANGUAGE
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/10 border border-white/10">
                    {LANGUAGES.map((lang) => {
                      const isSelected = locale === lang.code;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => {
                            router.replace(pathname, { locale: lang.code });
                            setMobileMenuOpen(false);
                          }}
                          className={`min-h-11 py-2 rounded-lg text-[13px] font-bold transition-all text-center cursor-pointer ${
                            isSelected
                              ? "bg-[#0A9AD9] text-white shadow-md"
                              : "text-white/70 hover:text-white hover:bg-white/5"
                          }`}
                        >
                          {lang.shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    findNearest();
                  }}
                  className="w-full min-h-12 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0A9AD9] text-white font-extrabold text-[15px] font-marathi-display"
                >
                  <MapPin className="w-4 h-4" />
                  <span>{locale === "mr" ? "जवळचे दालन" : locale === "hi" ? "नज़दीकी शाखा" : "Nearest Store"}</span>
                </button>

                <a
                  href={`tel:${phoneTel}`}
                  className="w-full min-h-12 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/10 text-white font-bold text-[14px] tabular-nums"
                >
                  <Phone className="w-4 h-4 text-[#0A9AD9]" />
                  <span>{PLACEHOLDERS.CONTACT_PHONE}</span>
                </a>

                <a
                  href={`https://wa.me/${cleanPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-12 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 ring-1 ring-white/15 text-white/90 font-bold text-[14px]"
                >
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  <span>{isMarathi ? "प्रश्न विचारा (व्हॉट्सॲप)" : locale === "hi" ? "सवाल पूछें (व्हाट्सऐप)" : "Ask a question (WhatsApp)"}</span>
                </a>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Nearest-store sheet (portalled to body) */}
      {nearestSheet}
    </header>
  );
}

/** Small date fruit (khajur) mark used on the Dates nav pill. */
function DateFruitIcon({ className }: { className?: string }) {
  const uid = React.useId().replace(/:/g, "");
  const a = `anf-date-a-${uid}`;
  const b = `anf-date-b-${uid}`;
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={a} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#B8692A" />
          <stop offset="1" stopColor="#5A2A0C" />
        </linearGradient>
        <linearGradient id={b} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D08A3C" />
          <stop offset="1" stopColor="#7A3A12" />
        </linearGradient>
      </defs>
      <ellipse cx="12.5" cy="18" rx="6" ry="9.5" transform="rotate(-24 12.5 18)" fill={`url(#${a})`} />
      <ellipse cx="20" cy="17" rx="6" ry="9.5" transform="rotate(18 20 17)" fill={`url(#${b})`} />
      <ellipse cx="18.2" cy="12.5" rx="1.6" ry="3.6" transform="rotate(18 18.2 12.5)" fill="#fff" opacity=".35" />
      <path d="M16.5 7.2c.6-2.2 2.2-3.6 4.4-4.1-.4 2.1-1.9 3.7-4.4 4.1z" fill="#3F7D3A" />
      <path d="M16.2 8.2c-.3-1.5-.2-2.6.4-3.6" stroke="#6B4A1F" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
