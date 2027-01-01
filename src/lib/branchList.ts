import { BRANCHES_LIST } from "@/data/branches";
import { BRANCH_GEO } from "@/data/branchGeo";
import type { Branch } from "@/types";

/**
 * What the admin panel changes on top of `@/data/branches`: stores added or edited there,
 * and the slugs of stores that were switched off. Small enough to send with every page.
 */
export type BranchOverlay = { items: Branch[]; hidden: string[] };

/** Stores shipped with the website, with their approximate map position. */
export const STATIC_BRANCHES: Branch[] = BRANCHES_LIST.map((b) => ({ ...b, ...BRANCH_GEO[b.slug] }));

export function applyOverlay({ items, hidden }: BranchOverlay): Branch[] {
  const bySlug = new Map(items.map((b) => [b.slug, b]));
  const known = new Set(STATIC_BRANCHES.map((b) => b.slug));
  return [
    ...STATIC_BRANCHES.filter((b) => !hidden.includes(b.slug)).map((b) => bySlug.get(b.slug) ?? b),
    ...items.filter((b) => !known.has(b.slug)),
  ];
}

/** Shops a customer can visit (harbour intake centres are not shops). */
export const isShop = (b: Branch) => b.type !== "port";
