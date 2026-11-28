/** Pure listing filter / sort rules (unit-tested in __tests__/listing-filters.test.ts). */
export type PricedItem = { priced: boolean; onRoadMin: number; exMin: number };

/** Price sort with unpriced models always last, whichever direction. */
export function sortByPrice<T extends PricedItem>(list: T[], dir: "asc" | "desc"): T[] {
  return [...list].sort((a, b) => {
    if (a.priced !== b.priced) return a.priced ? -1 : 1;
    if (!a.priced) return 0;
    return dir === "asc" ? a.onRoadMin - b.onRoadMin : b.onRoadMin - a.onRoadMin;
  });
}

/**
 * Budget rules: the slider at its maximum ("Any") keeps unpriced models; any budget (slider or URL
 * ex-showroom range) excludes them, since we can't say they fit.
 */
export function passesBudget(
  item: PricedItem,
  b: { maxBudget: number; sliderMax: number; exRange: [number, number] | null },
): boolean {
  const budgetSet = !!b.exRange || b.maxBudget < b.sliderMax;
  if (!budgetSet) return true;
  if (!item.priced) return false;
  if (b.exRange) return item.exMin >= b.exRange[0] && item.exMin <= b.exRange[1];
  return item.onRoadMin <= b.maxBudget;
}
