import { NextResponse } from "next/server";
import { SPECIES_LIST } from "@/data/species";
import { getSitePricing } from "@/lib/sitePricing";
import { priceText, availabilityText } from "@/lib/sitePricingShared";

export const revalidate = 60;

export interface CatchBoardRow {
  slug: string;
  fish: string;
  price: string;
  status: string | null;
}

export interface CatchApiResponse {
  show: boolean;
  updatedAt: string | null;
  rows: CatchBoardRow[];
}

/** Today's live prices from the admin stock sheet (respects the head-office show/hide switch). */
export async function GET() {
  const pricing = await getSitePricing();
  const data: CatchApiResponse = {
    show: pricing.show,
    updatedAt: pricing.updatedAt,
    rows: SPECIES_LIST.map((s) => ({
      slug: s.slug,
      fish: `${s.nameEn} (${s.nameMr})`,
      price: priceText(pricing, s.slug, "en").text,
      status: availabilityText(pricing, s.slug, "en")?.text ?? null,
    })),
  };
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
  });
}
