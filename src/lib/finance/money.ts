import currency from 'currency.js';

/**
 * Money is stored as integer cents everywhere in state and in the domain.
 * currency.js is only used for formatting and parsing user input.
 */

/** Converts a dollar amount (possibly a float) to integer cents. */
export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

type FormatOptions = {
  /** Prefix positive values with `+` (negative values always get `-`). */
  signed?: boolean;
};

/** Formats integer cents as US dollars, e.g. `483600` → `$4,836.00`. */
export function formatCents(
  cents: number,
  { signed = false }: FormatOptions = {},
) {
  const formatted = currency(Math.abs(cents), { fromCents: true }).format();
  if (cents < 0) {
    return `-${formatted}`;
  }
  return signed && cents > 0 ? `+${formatted}` : formatted;
}

/**
 * Parses a money string typed by the user (e.g. `"1,234.5"`, `"$20"`) into
 * integer cents. Returns `NaN` for input that does not contain a number.
 */
export function parseMoneyInput(input: string): number {
  const trimmed = input.trim();
  if (!/\d/.test(trimmed)) {
    return Number.NaN;
  }
  return currency(trimmed).intValue;
}
