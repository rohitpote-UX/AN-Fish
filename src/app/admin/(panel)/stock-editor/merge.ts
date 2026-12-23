/** One fish's typed-in numbers. `closing` is null while the count is not entered. */
export type StockVals = { price: number; opening: number; added: number; closing: number | null; soldOut: boolean };
export type StockField = keyof StockVals;

export const STOCK_FIELDS: StockField[] = ["price", "opening", "added", "closing", "soldOut"];
const eq = (a: number | boolean | null, b: number | boolean | null) =>
  typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 0.005 : a === b;

/**
 * Combine a saved form with what is in the database now, so a sheet that was open for a while never undoes
 * a purchase (or another person's change) made in the meantime.
 *  - field the user did not change → keep the database value
 *  - field only the user changed   → take the user's value
 *  - field both changed, differently → conflict (nothing is saved, the user checks the new number)
 *
 * `seen` is what the user's screen showed, `now` is the database row (null = no row for today yet).
 */
export function mergeStock(mine: StockVals, seen: StockVals, now: StockVals | null): { vals: StockVals; conflicts: StockField[] } {
  if (!now) return { vals: mine, conflicts: [] };
  const conflicts: StockField[] = [];
  const pick = <K extends StockField>(k: K): StockVals[K] => {
    if (eq(mine[k], seen[k])) return now[k];
    if (!eq(now[k], seen[k]) && !eq(now[k], mine[k])) conflicts.push(k);
    return mine[k];
  };
  const [price, opening, added, closing, soldOut] = [pick("price"), pick("opening"), pick("added"), pick("closing"), pick("soldOut")];
  return { vals: { price, opening, added, closing, soldOut }, conflicts };
}
