import { type EntityOf, view } from 'react-fate';
import type { AppFateClient } from './client';

export type TransactionEntity = EntityOf<AppFateClient, 'Transaction'>;
export type BudgetEntity = EntityOf<AppFateClient, 'Budget'>;
export type PotEntity = EntityOf<AppFateClient, 'Pot'>;
export type BalanceEntity = EntityOf<AppFateClient, 'Balance'>;
export type MetaEntity = EntityOf<AppFateClient, 'Meta'>;
export type FinanceEntity = EntityOf<AppFateClient, 'Finance'>;

export const BalanceView = view<BalanceEntity>()({
  id: true,
  current: true,
  income: true,
  expenses: true,
});

export const TransactionView = view<TransactionEntity>()({
  id: true,
  name: true,
  avatar: true,
  category: true,
  date: true,
  amount: true,
  recurring: true,
});

export const BudgetView = view<BudgetEntity>()({
  id: true,
  category: true,
  maximum: true,
  theme: true,
});

export const PotView = view<PotEntity>()({
  id: true,
  name: true,
  target: true,
  total: true,
  theme: true,
});

export const MetaView = view<MetaEntity>()({
  id: true,
  seededAt: true,
  version: true,
});

/** Root lists, all on the `Finance` record. */
export const FinanceView = view<FinanceEntity>()({
  id: true,
  transactions: { items: { node: TransactionView } },
  budgets: { items: { node: BudgetView } },
  pots: { items: { node: PotView } },
});

/* Requests for `useRequest` / `client.request`. */

export const balanceRequest = { balance: { view: BalanceView } } as const;
export const financeRequest = { finance: { view: FinanceView } } as const;
export const metaRequest = { meta: { view: MetaView } } as const;
