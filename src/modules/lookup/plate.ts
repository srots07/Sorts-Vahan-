/** Indian registration numbers: state series (AP39AB1234, DL3CAB1234) and Bharat series (22BH1234AA). */
const STATE_CODES = new Set(
  "AN AP AR AS BR CG CH DD DL DN GA GJ HP HR JH JK KA KL LA LD MH ML MN MP MZ NL OD OR PB PY RJ SK TG TN TR TS UA UK UP WB".split(" "),
);

export const PLATE_HINT = "Enter a registration number like AP39AB1234 or 22BH1234AA.";

/** Uppercases and drops the spaces, dots and hyphens people type between plate groups. */
export function normalisePlate(raw: string): string {
  return raw.toUpperCase().replace(/[\s.-]/g, "");
}

export function isValidPlate(plate: string): boolean {
  if (/^\d{2}BH\d{4}[A-Z]{1,2}$/.test(plate)) return true;
  const m = /^([A-Z]{2})\d{1,2}[A-Z]{0,3}\d{4}$/.exec(plate);
  return m !== null && STATE_CODES.has(m[1]);
}
