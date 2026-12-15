import type { Balance, Budget, Pot, Transaction } from '@/lib/data/schema';
import { clientQuery, clientSchema, dataView, list } from 'react-fate';

/** Seed bookkeeping. `seededAt === null` means the store was never seeded. */
export type Meta = {
  id: 'meta';
  seededAt: string | null;
  version: number;
};

/** Owner of the root lists (client roots are single records, not lists). */
export type Finance = {
  id: 'main';
  transactions: Transaction[];
  budgets: Budget[];
  pots: Pot[];
};

export const TransactionData = dataView<Transaction>('Transaction')({
  id: true,
  name: true,
  avatar: true,
  category: true,
  date: true,
  amount: true,
  recurring: true,
});

export const BudgetData = dataView<Budget>('Budget')({
  id: true,
  category: true,
  maximum: true,
  theme: true,
});

export const PotData = dataView<Pot>('Pot')({
  id: true,
  name: true,
  target: true,
  total: true,
  theme: true,
});

export const BalanceData = dataView<Balance>('Balance')({
  id: true,
  current: true,
  income: true,
  expenses: true,
});

export const MetaData = dataView<Meta>('Meta')({
  id: true,
  seededAt: true,
  version: true,
});

export const FinanceData = dataView<Finance>('Finance')({
  id: true,
  transactions: list(TransactionData),
  budgets: list(BudgetData),
  pots: list(PotData),
});

export const schema = clientSchema({
  roots: {
    balance: { id: 'balance', type: 'Balance' },
    finance: { id: 'main', type: 'Finance' },
    meta: { id: 'meta', type: 'Meta' },
    budget: clientQuery.byId('Budget'),
    pot: clientQuery.byId('Pot'),
    transaction: clientQuery.byId('Transaction'),
  },
  types: {
    Balance: {
      defaults: (id) => ({ id, current: 0, income: 0, expenses: 0 }),
      view: BalanceData,
    },
    Budget: {
      defaults: (id) => ({
        id,
        category: 'General',
        maximum: 0,
        theme: '#000000',
      }),
      view: BudgetData,
    },
    Finance: {
      defaults: (id) => ({ id, transactions: [], budgets: [], pots: [] }),
      view: FinanceData,
    },
    Meta: {
      defaults: (id) => ({ id, seededAt: null, version: 0 }),
      view: MetaData,
    },
    Pot: {
      defaults: (id) => ({
        id,
        name: '',
        target: 0,
        total: 0,
        theme: '#000000',
      }),
      view: PotData,
    },
    Transaction: {
      defaults: (id) => ({
        id,
        name: '',
        avatar: '',
        category: 'General',
        date: '',
        amount: 0,
        recurring: false,
      }),
      view: TransactionData,
    },
  },
});
