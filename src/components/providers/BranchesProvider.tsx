"use client";

import React, { createContext, useContext, useMemo } from "react";
import { STATIC_BRANCHES, applyOverlay, type BranchOverlay } from "@/lib/branchList";
import type { Branch } from "@/types";

const Ctx = createContext<Branch[]>(STATIC_BRANCHES);

/** Makes the live store list (website data + admin panel) available to client components. */
export function BranchesProvider({ overlay, children }: { overlay: BranchOverlay; children: React.ReactNode }) {
  const list = useMemo(() => applyOverlay(overlay), [overlay]);
  return <Ctx.Provider value={list}>{children}</Ctx.Provider>;
}

export const useBranches = () => useContext(Ctx);
