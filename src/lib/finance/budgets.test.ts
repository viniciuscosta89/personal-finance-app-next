import { seedData } from '@/lib/data/seed-data';
import { describe, expect, it } from 'vite-plus/test';
import {
  budgetSummaries,
  budgetTotals,
  latestByCategory,
  spentByCategory,
} from './budgets';

const { budgets, transactions } = seedData;
const august = { year: 2024, month: 8 };

describe('spentByCategory', () => {
  it('sums August expenses per category (cents)', () => {
    // James Thompson -5.00 + Pixel Playground -10.00
    expect(spentByCategory(transactions, 'Entertainment', august)).toBe(1500);
    // Spark Electric Solutions -100.00 + Rina Sato -50.00
    expect(spentByCategory(transactions, 'Bills', august)).toBe(15000);
    // Savory Bites -55.50 + Ethan Clark -32.50 + Ella Phillips -45.00
    expect(spentByCategory(transactions, 'Dining Out', august)).toBe(13300);
    // William Harris -10.00 + Serenity Spa -30.00
    expect(spentByCategory(transactions, 'Personal Care', august)).toBe(4000);
  });

  it('ignores income', () => {
    expect(
      spentByCategory(
        [
          {
            id: 'a',
            name: 'Refund',
            avatar: '',
            category: 'Shopping',
            date: '2024-08-10T00:00:00Z',
            amount: 2000,
            recurring: false,
          },
        ],
        'Shopping',
        august,
      ),
    ).toBe(0);
  });
});

describe('latestByCategory', () => {
  it('returns the 3 most recent transactions, newest first', () => {
    const latest = latestByCategory(transactions, 'Entertainment');
    expect(latest.map((t) => [t.name, t.date])).toEqual([
      ['Pixel Playground', '2024-08-11T18:45:38Z'],
      ['James Thompson', '2024-08-11T15:45:38Z'],
      ['Rina Sato', '2024-07-13T09:15:32Z'],
    ]);
  });

  it('returns an empty list for a category without transactions', () => {
    expect(latestByCategory([], 'Groceries')).toEqual([]);
    expect(spentByCategory([], 'Groceries', august)).toBe(0);
  });
});

describe('budgetSummaries', () => {
  it('adds spent, remaining and latest to each budget', () => {
    const summaries = budgetSummaries(budgets, transactions);
    expect(
      summaries.map(({ category, maximum, spent, remaining, latest }) => ({
        category,
        maximum,
        spent,
        remaining,
        latest: latest.length,
      })),
    ).toEqual([
      {
        category: 'Entertainment',
        maximum: 5000,
        spent: 1500,
        remaining: 3500,
        latest: 3,
      },
      {
        category: 'Bills',
        maximum: 75000,
        spent: 15000,
        remaining: 60000,
        latest: 3,
      },
      {
        category: 'Dining Out',
        maximum: 7500,
        spent: 13300,
        remaining: 0,
        latest: 3,
      },
      {
        category: 'Personal Care',
        maximum: 10000,
        spent: 4000,
        remaining: 6000,
        latest: 3,
      },
    ]);
  });

  it('totals spent and limits', () => {
    expect(budgetTotals(budgets, transactions)).toEqual({
      spent: 1500 + 15000 + 13300 + 4000,
      limit: 5000 + 75000 + 7500 + 10000,
    });
  });
});
