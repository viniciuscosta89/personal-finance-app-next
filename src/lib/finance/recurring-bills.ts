import type { Category, Transaction } from '@/lib/data/schema';
import {
  dayOfMonth,
  isSameMonth,
  latestTransactionDate,
  toYearMonth,
} from './dates';
import { searchTransactions, type SortOption } from './transactions';

export type RecurringBill = {
  /** Id of the most recent occurrence. */
  id: string;
  name: string;
  avatar: string;
  category: Category;
  /** Bill amount as positive cents. */
  amount: number;
  /** Day of the month (UTC) the bill is due. */
  dueDay: number;
  /** ISO date of the most recent occurrence. */
  lastDate: string;
};

export type BillStatus = 'paid' | 'due-soon' | 'upcoming';

/** Bills due within this many days after the reference day are "due soon". */
export const DUE_SOON_DAYS = 5;

/** One bill per vendor (name), from its most recent recurring transaction. */
export function recurringBills(
  txs: ReadonlyArray<Transaction>,
): RecurringBill[] {
  const latest = new Map<string, Transaction>();
  for (const t of txs) {
    if (!t.recurring) {
      continue;
    }
    const previous = latest.get(t.name);
    if (!previous || Date.parse(t.date) > Date.parse(previous.date)) {
      latest.set(t.name, t);
    }
  }
  return [...latest.values()].map((t) => ({
    id: t.id,
    name: t.name,
    avatar: t.avatar,
    category: t.category,
    amount: Math.abs(t.amount),
    dueDay: dayOfMonth(t.date),
    lastDate: t.date,
  }));
}

/**
 * - `paid`: the vendor has a recurring transaction in the reference month on
 *   or before the reference day.
 * - `due-soon`: not paid and due in `(refDay, refDay + 5]`.
 * - `upcoming`: everything else.
 */
export function billStatus(
  bill: Pick<RecurringBill, 'name' | 'dueDay'>,
  txs: ReadonlyArray<Transaction>,
  refDate: Date,
): BillStatus {
  const month = toYearMonth(refDate);
  const refDay = refDate.getUTCDate();
  const paid = txs.some(
    (t) =>
      t.recurring &&
      t.name === bill.name &&
      isSameMonth(t.date, month) &&
      dayOfMonth(t.date) <= refDay,
  );
  if (paid) {
    return 'paid';
  }
  // Only compares days of the month: the window does not wrap into the next
  // month (a bill due on the 2nd is not "due soon" on the 30th). Fine for the
  // data.json reference date (Aug 19); revisit if the reference date can be
  // near a month end.
  if (bill.dueDay > refDay && bill.dueDay <= refDay + DUE_SOON_DAYS) {
    return 'due-soon';
  }
  return 'upcoming';
}

type CountTotal = { count: number; total: number };

export type RecurringBillsSummary = {
  paid: CountTotal;
  /** Every unpaid bill this month, including the ones due soon (as in the design). */
  upcoming: CountTotal;
  dueSoon: CountTotal;
  /** Sum of all bills (positive cents). */
  totalBills: number;
};

export function recurringBillsSummary(
  txs: ReadonlyArray<Transaction>,
  refDate: Date = latestTransactionDate(txs),
): RecurringBillsSummary {
  const summary: RecurringBillsSummary = {
    paid: { count: 0, total: 0 },
    upcoming: { count: 0, total: 0 },
    dueSoon: { count: 0, total: 0 },
    totalBills: 0,
  };
  for (const bill of recurringBills(txs)) {
    const status = billStatus(bill, txs, refDate);
    summary.totalBills += bill.amount;
    if (status === 'paid') {
      summary.paid.count++;
      summary.paid.total += bill.amount;
      continue;
    }
    summary.upcoming.count++;
    summary.upcoming.total += bill.amount;
    if (status === 'due-soon') {
      summary.dueSoon.count++;
      summary.dueSoon.total += bill.amount;
    }
  }
  return summary;
}

const byName = (a: RecurringBill, b: RecurringBill) =>
  a.name.localeCompare(b.name, 'en');

const billComparators: Record<
  SortOption,
  (a: RecurringBill, b: RecurringBill) => number
> = {
  // As in the brief: "latest" lists the earliest day of the month first.
  latest: (a, b) => a.dueDay - b.dueDay || byName(a, b),
  oldest: (a, b) => b.dueDay - a.dueDay || byName(a, b),
  'a-z': (a, b) => byName(a, b),
  'z-a': (a, b) => byName(b, a),
  highest: (a, b) => b.amount - a.amount || byName(a, b),
  lowest: (a, b) => a.amount - b.amount || byName(a, b),
};

export function sortBills(
  bills: ReadonlyArray<RecurringBill>,
  sort: SortOption,
): RecurringBill[] {
  return [...bills].sort(billComparators[sort]);
}

/** Case-insensitive, trimmed search on the bill name. */
export function searchBills(
  bills: ReadonlyArray<RecurringBill>,
  query: string | undefined,
): RecurringBill[] {
  return searchTransactions(bills, query);
}
