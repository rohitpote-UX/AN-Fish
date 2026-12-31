import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { generatePageMetadata } from "@/lib/seo";
import { BranchesExplorer } from "@/components/sections/branches/BranchesExplorer";
import { BranchesVisitBar } from "@/components/sections/branches/BranchesVisitBar";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return generatePageMetadata({
    locale,
    path: "/branches",
    titleMr: "आमची सर्व दालने",
    titleEn: "All Our Stores",
    descriptionMr: "स्वच्छ, वातानुकूलित आणि दुर्गंधीमुक्त वातावरणात ताजी मासोळी निवडीचा अनुभव घ्या.",
    descriptionEn: "Experience odor-free, climate-controlled fresh seafood retail at every AN Fish World store.",
  });
}

export default async function BranchesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as any)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("branchesPage");

  return (
    <div
      data-section="branches-page"
      className="relative min-h-screen bg-[#071A24] text-white pt-32 sm:pt-36 pb-14 sm:pb-14 overflow-hidden selection:bg-[#0A9AD9] selection:text-white"
    >
      {/* Ocean Caustics Backdrops */}
      <div
        className="absolute top-0 right-0 w-full h-[650px] bg-[radial-gradient(circle_at_85%_20%,rgba(11,157,216,0.14)_0%,transparent_60%)] pointer-events-none select-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-0 left-0 w-full h-[500px] bg-[radial-gradient(circle_at_15%_90%,rgba(110,198,240,0.08)_0%,transparent_50%)] pointer-events-none select-none"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="font-marathi-display text-[2rem] font-extrabold !leading-tight tracking-tight text-white sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-2 max-w-2xl font-marathi-body text-base leading-relaxed text-[#E9F7FF]/80 sm:text-lg">
          {t("subtitle")}
        </p>

        {/* Nearest store first: it is what most visitors came for */}
        <BranchesVisitBar locale={locale} />

        <div className="mt-8">
          <BranchesExplorer locale={locale} />
        </div>
      </div>
    </div>
  );
}
