import type { MetadataRoute } from "next";
import { SPECIES_LIST } from "@/data/species";
import { getPublicBranches } from "@/lib/publicBranches";
import { AEO_SLUGS } from "@/data/aeo";
import { HOTELS } from "@/data/hotels";
import { SITE_URL } from "@/lib/schema";

const LOCALES = ["mr", "en", "hi"] as const;

export const revalidate = 3600;

/** Every public page in all three languages, each listing its language versions (hreflang). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const branches = await getPublicBranches();
  const pages: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
    { path: "", priority: 1, freq: "daily" },
    { path: "/catch", priority: 0.9, freq: "daily" },
    { path: "/branches", priority: 0.9, freq: "weekly" },
    { path: "/khajur", priority: 0.9, freq: "daily" },
    { path: "/hotels", priority: 0.8, freq: "monthly" },
    ...HOTELS.map((h) => ({ path: `/hotels/${h.slug}`, priority: 0.8, freq: "monthly" as const })),
    { path: "/our-story", priority: 0.7, freq: "monthly" },
    { path: "/our-freshness/the-fresh-chain", priority: 0.6, freq: "monthly" },
    { path: "/our-freshness/clean-and-cut", priority: 0.6, freq: "monthly" },
    { path: "/journal/media", priority: 0.5, freq: "weekly" },
    { path: "/journal/stories", priority: 0.5, freq: "weekly" },
    { path: "/wholesale", priority: 0.7, freq: "monthly" },
    { path: "/contact", priority: 0.7, freq: "monthly" },
    { path: "/privacy", priority: 0.2, freq: "yearly" },
    { path: "/terms", priority: 0.2, freq: "yearly" },
    ...AEO_SLUGS.map((s) => ({ path: `/${s}`, priority: 0.8, freq: "monthly" as const })),
    ...branches.map((b) => ({ path: `/branches/${b.slug}`, priority: 0.7, freq: "daily" as const })),
    ...SPECIES_LIST.map((s) => ({ path: `/catch/${s.slug}`, priority: 0.7, freq: "daily" as const })),
  ];
  const now = new Date();
  return pages.flatMap((p) =>
    LOCALES.map((l) => ({
      url: `${SITE_URL}/${l}${p.path}`,
      lastModified: now,
      changeFrequency: p.freq,
      priority: l === "mr" ? p.priority : Math.max(0.1, +(p.priority - 0.1).toFixed(1)),
      alternates: { languages: { ...Object.fromEntries(LOCALES.map((x) => [x, `${SITE_URL}/${x}${p.path}`])), "x-default": `${SITE_URL}/mr${p.path}` } },
    })),
  );
}
