/**
 * Input normalisation helpers shared by the API routes.
 *
 * Browsers submit "" for empty <input> fields. Writing "" into a Postgres
 * numeric/integer column raises `invalid input syntax for type numeric`,
 * which surfaces to the farmer as an unexplained "server error". These
 * helpers map blank values to NULL so optional fields can simply be left
 * empty.
 */

/** "" | null | undefined -> null, otherwise the trimmed string. */
export function text(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  const t = String(v).trim();
  return t === "" ? null : t;
}

const BN_TO_EN_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

export function toAsciiDigits(str: string): string {
  return str.replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] ?? d);
}

/**
 * Optional decimal. Converts any Bengali digits (০-৯) to ASCII digits (0-9).
 * Drizzle's `numeric` columns take a string, so we return a normalised string
 * (or null when blank/invalid).
 */
export function numeric(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  const t = toAsciiDigits(String(v).trim());
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? String(n) : null;
}

/** Optional whole number, handling Bengali numerals as well. */
export function intOrNull(v: unknown): number | null {
  if (v === undefined || v === null) return null;
  const t = toAsciiDigits(String(v).trim());
  if (t === "") return null;
  const n = Number.parseInt(t, 10);
  return Number.isFinite(n) ? n : null;
}

/** Whole number with a fallback (e.g. counters that default to 0). */
export function intOr(v: unknown, fallback: number): number {
  const n = intOrNull(v);
  return n === null ? fallback : n;
}

/** Optional date — rejects unparseable values instead of throwing. */
export function dateOrNull(v: unknown): Date | null {
  if (v === undefined || v === null) return null;
  const t = String(v).trim();
  if (t === "") return null;
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d;
}
