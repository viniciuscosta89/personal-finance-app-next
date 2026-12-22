import type { Transaction } from '@/lib/data/schema';

/**
 * The app's "today" is the most recent transaction date (2024-08-19 in
 * data.json), not the system clock. Everything uses UTC getters so results
 * do not depend on the user's time zone.
 */

/** Year and 1-based month (August = 8). */
export type YearMonth = { year: number; month: number };

/**
 * Latest transaction date. With no transactions there is no data-derived
 * "today", so it falls back to the current time.
 */
export function latestTransactionDate(
  txs: ReadonlyArray<Pick<Transaction, 'date'>>,
): Date {
  if (txs.length === 0) {
    return new Date();
  }
  let max = Number.NEGATIVE_INFINITY;
  for (const t of txs) {
    max = Math.max(max, Date.parse(t.date));
  }
  return new Date(max);
}

export function toYearMonth(date: Date): YearMonth {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

/** Month of the latest transaction. */
export function currentMonth(
  txs: ReadonlyArray<Pick<Transaction, 'date'>>,
): YearMonth {
  return toYearMonth(latestTransactionDate(txs));
}

export function isSameMonth(dateIso: string, { year, month }: YearMonth) {
  const date = new Date(dateIso);
  return date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month;
}

/** Day of the month (UTC). */
export function dayOfMonth(dateIso: string): number {
  return new Date(dateIso).getUTCDate();
}

const txDateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** `'2024-08-19T14:23:11Z'` → `'19 Aug 2024'`. */
export function formatTxDate(iso: string): string {
  return txDateFormat.format(new Date(iso));
}
