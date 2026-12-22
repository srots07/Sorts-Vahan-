/** 1 bhp in kW. */
const KW_PER_BHP = 0.7457;

/**
 * Motor power in kW for an electric vehicle whose specs give only bhp. EV third-party insurance and
 * kW-based tax rules need kW; without this fallback such vehicles get no on-road price. Not used for
 * other fuels, where kW-based rules don't apply.
 */
export function kwFromBhp(specs: Record<string, unknown> | null | undefined, fuel: string | null | undefined): number | null {
  if (!fuel || !/electric/i.test(fuel)) return null;
  const bhp = Number(specs?.powerBhp);
  return bhp > 0 ? Math.round(bhp * KW_PER_BHP * 10) / 10 : null;
}
