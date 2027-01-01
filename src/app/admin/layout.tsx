import type { Metadata, Viewport } from "next";
import "@/app/globals.css";
import { LangProvider } from "@/components/admin/Lang";
import { getAdminLang, getAdminNames } from "@/lib/adminLang";

export const metadata: Metadata = {
  title: "AN Fish World — Admin",
  robots: { index: false, follow: false },
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "AN Fish Admin", statusBarStyle: "default" },
  icons: { apple: "/brand/icon-192.png" },
};

export const viewport: Viewport = { themeColor: "#071D2B", width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Space taken by the clock / camera cut-out and the home bar when the panel runs as an installed app (0 in a browser). */
const SAFE = { "--sat": "env(safe-area-inset-top, 0px)", "--sab": "env(safe-area-inset-bottom, 0px)" } as React.CSSProperties;

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getAdminLang();
  return (
    <html lang={lang}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={SAFE} className="min-h-screen bg-[#F4F7F5] text-[#071C2C] antialiased"><LangProvider lang={lang} names={await getAdminNames()}>{children}</LangProvider></body>
    </html>
  );
}
