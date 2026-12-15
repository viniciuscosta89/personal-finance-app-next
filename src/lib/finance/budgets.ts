import type { Budget, Category, Transaction } from '@/lib/data/schema';
import { currentMonth, isSameMonth, type YearMonth } from './dates';

/** Total spent (positive cents) in a category during `month`. */
export function spentByCategory(
  txs: ReadonlyArray<Transaction>,
  category: Category,
  month: YearMonth,
): number {
  let spent = 0;
  for (const t of txs) {
    if (t.category === category && t.amount < 0 && isSameMonth(t.date, month)) {
      spent -= t.amount;
    }
  }
  return spent;
}

/** Most recent `n` transactions of a category (any month), newest first. */
export function latestByCategory(
  txs: ReadonlyArray<Transaction>,
  category: Category,
  n = 3,
): Transaction[] {
  return txs
    .filter((t) => t.category === category)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, n);
}

export type BudgetSummary = Budget & {
  /** Spent this month (positive cents). */
  spent: number;
  /** `max(0, maximum - spent)` in cents. */
  remaining: number;
  latest: Transaction[];
};

export function budgetSummaries(
  budgets: ReadonlyArray<Budget>,
  txs: ReadonlyArray<Transaction>,
): BudgetSummary[] {
  const month = currentMonth(txs);
  return budgets.map((budget) => {
    const spent = spentByCategory(txs, budget.category, month);
    return {
      ...budget,
      spent,
      remaining: Math.max(0, budget.maximum - spent),
      latest: latestByCategory(txs, budget.category),
    };
  });
}

/** Totals for the budgets donut: spent this month vs. sum of limits. */
export function budgetTotals(
  budgets: ReadonlyArray<Budget>,
  txs: ReadonlyArray<Transaction>,
): { spent: number; limit: number } {
  const month = currentMonth(txs);
  let spent = 0;
  let limit = 0;
  for (const budget of budgets) {
    spent += spentByCategory(txs, budget.category, month);
    limit += budget.maximum;
  }
  return { spent, limit };
}
