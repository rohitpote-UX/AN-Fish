import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import {
  geistSans,
  geistMono,
  baloo2,
  notoSansDevanagari,
  playfair,
} from "@/app/fonts";
import "@/app/globals.css";
import { BranchesProvider } from "@/components/providers/BranchesProvider";
import { getBranchOverlay } from "@/lib/publicBranches";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { Preloader } from "@/components/layout/Preloader";
import { Header } from "@/components/layout/Header";
import { FishCursor } from "@/components/layout/FishCursor";
import { StickyActions } from "@/components/layout/StickyActions";
import { FooterCtaBand } from "@/components/layout/FooterCtaBand";
import { Footer } from "@/components/layout/Footer";
import { JsonLd } from "@/components/seo/JsonLd";
import { founderSchema, graph, organizationSchema, websiteSchema } from "@/lib/schema";

// Header, footer and maps list the stores from the admin panel, so every page refreshes at least this often.
export const revalidate = 300;

/** Phone browser bar takes the brand colour. */
export const viewport: Viewport = { themeColor: "#071C2C", width: "device-width", initialScale: 1 };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";

  const title = isMarathi
    ? "ए एन फिश वर्ल्ड, कराड | लाडक्या ग्राहकांची लाडकी फिश कंपनी — Fresh Fish Retail"
    : isHindi
    ? "ए एन फिश वर्ल्ड, कराड | चहेते ग्राहकों की चहेती फिश कंपनी — Fresh Fish Retail"
    : "AN Fish World, Karad | Our Beloved Customers' Beloved Fish Company — Fresh Fish Retail";

  const description = isMarathi
    ? "रत्नागिरी आणि मालवणच्या पहाटे ४:०० AM लिलावातून थेट निवडलेली, ०°C लिक्विड आईसमध्ये सुरक्षित आणलेली, १००% फॉर्मेलिनमुक्त ताजी मासोळी आता कराडमध्ये."
    : isHindi
    ? "रत्नागिरी और मालवण बंदरगाहों पर सुबह ४:०० AM नीलामी से चुनी गई, ०°C लिक्विड आइस में सुरक्षित लाई गई, १००% फॉर्मेलिन मुक्त ताजी मछली अब कराड में।"
    : "Selected at 4:00 AM coastal harbour auctions across Ratnagiri & Malvan, chilled in 0°C liquid ice slurry, and brought fresh to our stores across Karad.";

  return {
    title,
    description,
    metadataBase: new URL("https://anfishworld.com"),
    // Linked here, not as app/manifest.ts: that file would also replace the admin panel's own manifest.
    manifest: "/manifest.webmanifest",
    alternates: {
      canonical: `/${locale}`,
      languages: {
        mr: "/mr",
        en: "/en",
        hi: "/hi",
      },
    },
    openGraph: {
      title,
      description,
      locale: isMarathi ? "mr_IN" : isHindi ? "hi_IN" : "en_IN",
      type: "website",
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }

  setRequestLocale(locale);
  const [messages, overlay] = await Promise.all([getMessages(), getBranchOverlay()]);

  return (
    <html
      lang={locale}
      dir="ltr"
      className={`${geistSans.variable} ${geistMono.variable} ${baloo2.variable} ${notoSansDevanagari.variable} ${playfair.variable} antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FFFFFF] text-[#071A24] relative selection:bg-[#0A9AD9] selection:text-white">
        {/* Brand identity for Google & AI search (Organization + WebSite + founder) */}
        <JsonLd data={graph(organizationSchema(), websiteSchema(), founderSchema())} />

        {/* Awwwards-Style 3-Second First-Load Animated Intro Screen */}
        <Preloader />

        {/* Custom Studio Fish Cursor (Fine pointer only, auto-disables on touch) */}
        <FishCursor />

        {/* Accessibility: Skip to main content landmark */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0A9AD9] focus:text-white focus:rounded-lg focus:font-bold focus:shadow-xl focus:outline-none focus:ring-2 focus:ring-white"
        >
          Skip to main content / मुख्य मजकुराकडे जा
        </a>

        <NextIntlClientProvider locale={locale} messages={messages}>
          <BranchesProvider overlay={overlay}>
          <SmoothScrollProvider>
            {/* 70px Fixed Frosted Navigation Header */}
            <Header />

            {/* Main Page Landmark */}
            <main id="main-content" className="relative z-10 focus:outline-none">
              {children}
            </main>

            {/* Floating Call FAB (desktop) + phone bottom bar (Call / Nearest store / Stores) */}
            <StickyActions />

            {/* Persistent Full-Width Footer CTA Band */}
            <FooterCtaBand />

            {/* High-Contrast 10% Black Footer (Alethia 5-Column & Outposts System) */}
            <Footer />
            {/* room for the phone bottom action bar */}
            <div aria-hidden="true" className="h-[calc(4.25rem+env(safe-area-inset-bottom))] bg-[#071C2C] sm:hidden" />
          </SmoothScrollProvider>
          </BranchesProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
