import type { Balance, Budget, Pot, Transaction } from '@/lib/data/schema';
import { type BudgetSummary, budgetSummaries } from './budgets';
import {
  type RecurringBillsSummary,
  recurringBillsSummary,
} from './recurring-bills';
import { sortTransactions } from './transactions';

export type OverviewInput = {
  balance: Pick<Balance, 'current' | 'income' | 'expenses'>;
  pots: ReadonlyArray<Pot>;
  budgets: ReadonlyArray<Budget>;
  transactions: ReadonlyArray<Transaction>;
};

export type OverviewSummary = {
  balance: { current: number; income: number; expenses: number };
  pots: { totalSaved: number; top4: Pot[] };
  latestTransactions: Transaction[];
  budgets: BudgetSummary[];
  recurring: RecurringBillsSummary;
};

/**
 * Everything the Overview page shows. Income and expenses come straight from
 * the `Balance` record (data.json values); they are not recalculated from the
 * transactions. `current` changes with pot deposits/withdrawals.
 */
export function overviewSummary({
  balance,
  pots,
  budgets,
  transactions,
}: OverviewInput): OverviewSummary {
  return {
    balance: {
      current: balance.current,
      income: balance.income,
      expenses: balance.expenses,
    },
    pots: {
      totalSaved: pots.reduce((sum, pot) => sum + pot.total, 0),
      top4: pots.slice(0, 4),
    },
    latestTransactions: sortTransactions(transactions, 'latest').slice(0, 5),
    budgets: budgetSummaries(budgets, transactions),
    recurring: recurringBillsSummary(transactions),
  };
}
