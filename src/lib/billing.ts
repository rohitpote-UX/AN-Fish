import "server-only";

/** "YYYY-MM" for a date as seen in India. */
export function monthIST(d: Date = new Date()): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
}

/** All months from the branch's start month up to the current month, oldest first. */
export function monthsSince(start: Date): string[] {
  const out: string[] = [];
  const cur = monthIST();
  let [y, m] = monthIST(start).split("-").map(Number);
  while (`${y}-${String(m).padStart(2, "0")}` <= cur) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    if (++m > 12) { m = 1; y++; }
  }
  return out;
}

export type FeePayment = { month: string; amount: number; /** the month's fee when it was paid; null = older rows, taken as settled */ monthFee: number | null };

/** Months that still have money to come in, oldest first. A part payment leaves the rest of that month's fee due. */
export function duesOf(fee: number, start: Date, payments: FeePayment[]): { month: string; due: number }[] {
  const paid = new Map(payments.map((p) => [p.month, p]));
  return [...new Set([...monthsSince(start), ...paid.keys()])].sort().map((month) => {
    const p = paid.get(month);
    return { month, due: p ? Math.max(0, Math.round(((p.monthFee ?? p.amount) - p.amount) * 100) / 100) : fee };
  }).filter((x) => x.due > 0);
}
