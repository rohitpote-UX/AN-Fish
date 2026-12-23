/** "ए एन फिश वर्ल्ड — मुख्य दालन (कराड)" → "मुख्य दालन (कराड)" */
export const shortBranch = (n: unknown) => String(n ?? "").replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "").trim();

/** One stable colour per branch, used for its dot/badge everywhere. */
const PALETTE = ["#0EA5A0", "#3B82C4", "#D97706", "#8B5CF6", "#DC5252", "#16A36A", "#DB2777", "#0891B2"];
export const branchColor = (id: number | null | undefined) => (id ? PALETTE[(Number(id) - 1) % PALETTE.length] : "#071D2B");
