import { seedData } from '@/lib/data/seed-data';
import { describe, expect, it } from 'vite-plus/test';
import { overviewSummary } from './overview';

describe('overviewSummary', () => {
  const summary = overviewSummary(seedData);

  it('uses the balance record as is', () => {
    expect(summary.balance).toEqual({
      current: 483600,
      income: 381425,
      expenses: 170050,
    });
  });

  it('totals the pots and keeps the first four', () => {
    // 159 + 110 + 110 + 10 + 531 dollars
    expect(summary.pots.totalSaved).toBe(92000);
    expect(summary.pots.top4.map((p) => p.name)).toEqual([
      'Savings',
      'Concert Ticket',
      'Gift',
      'New Laptop',
    ]);
  });

  it('lists the 5 latest transactions', () => {
    expect(summary.latestTransactions.map((t) => t.name)).toEqual([
      'Savory Bites Bistro',
      'Emma Richardson',
      'Daniel Carter',
      // 2024-08-17T21:08 is later than Sun Park's 2024-08-17T16:12.
      'Urban Services Hub',
      'Sun Park',
    ]);
  });

  it('includes budgets and recurring bills', () => {
    expect(summary.budgets.map((b) => [b.category, b.spent])).toEqual([
      ['Entertainment', 1500],
      ['Bills', 15000],
      ['Dining Out', 13300],
      ['Personal Care', 4000],
    ]);
    expect(summary.recurring.paid).toEqual({ count: 4, total: 19000 });
    expect(summary.recurring.totalBills).toBe(38498);
  });
});
