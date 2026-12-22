import type { Transaction } from '@/lib/data/schema';
import { seedData } from '@/lib/data/seed-data';
import { describe, expect, it } from 'vite-plus/test';
import {
  filterByCategory,
  paginate,
  parseCategory,
  parsePage,
  parseSort,
  queryTransactions,
  searchTransactions,
  sortTransactions,
} from './transactions';

const txs = seedData.transactions;

const tx = (overrides: Partial<Transaction>): Transaction => ({
  id: 'x',
  name: 'X',
  avatar: '',
  category: 'General',
  date: '2024-08-01T00:00:00Z',
  amount: 0,
  recurring: false,
  ...overrides,
});

describe('sortTransactions', () => {
  it('latest / oldest', () => {
    expect(sortTransactions(txs, 'latest')[0].date).toBe(
      '2024-08-19T20:23:11Z',
    );
    expect(sortTransactions(txs, 'latest')[1].date).toBe(
      '2024-08-19T14:23:11Z',
    );
    expect(sortTransactions(txs, 'oldest')[0].date).toBe(
      '2024-07-02T09:25:51Z',
    );
  });

  it('a-z / z-a', () => {
    expect(sortTransactions(txs, 'a-z')[0].name).toBe('Aqua Flow Utilities');
    expect(sortTransactions(txs, 'z-a')[0].name).toBe('Yuna Kim');
  });

  it('highest / lowest use the signed amount', () => {
    expect(sortTransactions(txs, 'highest')[0].amount).toBe(335800);
    expect(sortTransactions(txs, 'lowest')[0].amount).toBe(-10000);
  });

  it('breaks ties by date desc, then id', () => {
    const items = [
      tx({ id: 'b', amount: 100, date: '2024-08-01T00:00:00Z' }),
      tx({ id: 'c', amount: 100, date: '2024-08-02T00:00:00Z' }),
      tx({ id: 'a', amount: 100, date: '2024-08-01T00:00:00Z' }),
    ];
    expect(sortTransactions(items, 'highest').map((t) => t.id)).toEqual([
      'c',
      'a',
      'b',
    ]);
  });

  it('does not mutate the input', () => {
    const copy = [...txs];
    sortTransactions(txs, 'a-z');
    expect(txs).toEqual(copy);
  });
});

describe('searchTransactions', () => {
  it('is case-insensitive and trims the query', () => {
    const result = searchTransactions(txs, '  emma ');
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((t) => t.name === 'Emma Richardson')).toBe(true);
  });

  it('returns everything for an empty query', () => {
    expect(searchTransactions(txs, '   ')).toHaveLength(49);
    expect(searchTransactions(txs, undefined)).toHaveLength(49);
  });
});

describe('filterByCategory', () => {
  it('filters by category or keeps all', () => {
    const bills = filterByCategory(txs, 'Bills');
    expect(bills.length).toBeGreaterThan(0);
    expect(bills.every((t) => t.category === 'Bills')).toBe(true);
    expect(filterByCategory(txs, 'all')).toHaveLength(49);
  });
});

describe('paginate', () => {
  it('splits 49 items into 5 pages of 10', () => {
    const page1 = paginate(txs, 1);
    expect(page1).toMatchObject({ page: 1, totalPages: 5, totalItems: 49 });
    expect(page1.items).toHaveLength(10);
    expect(paginate(txs, 5).items).toHaveLength(9);
  });

  it('clamps out-of-range pages', () => {
    expect(paginate(txs, 99).page).toBe(5);
    expect(paginate(txs, 0).page).toBe(1);
    expect(paginate(txs, -3).page).toBe(1);
  });

  it('always has at least one page', () => {
    expect(paginate([], 3)).toEqual({
      items: [],
      page: 1,
      totalPages: 1,
      totalItems: 0,
    });
  });
});

describe('param parsing', () => {
  it('parseSort falls back to latest', () => {
    expect(parseSort('a-z')).toBe('a-z');
    expect(parseSort('HIGHEST')).toBe('highest');
    expect(parseSort('nope')).toBe('latest');
    expect(parseSort(undefined)).toBe('latest');
    expect(parseSort(['oldest', 'a-z'])).toBe('oldest');
  });

  it('parseCategory accepts slugs and names, falls back to all', () => {
    expect(parseCategory('dining-out')).toBe('Dining Out');
    expect(parseCategory('Dining Out')).toBe('Dining Out');
    expect(parseCategory('bills')).toBe('Bills');
    expect(parseCategory('gambling')).toBe('all');
    expect(parseCategory(undefined)).toBe('all');
  });

  it('parsePage falls back to 1', () => {
    expect(parsePage('3')).toBe(3);
    expect(parsePage('abc')).toBe(1);
    expect(parsePage('-2')).toBe(1);
    expect(parsePage(undefined)).toBe(1);
  });
});

describe('queryTransactions', () => {
  it('composes search, filter, sort and pagination', () => {
    const result = queryTransactions(txs, {
      category: 'dining-out',
      sort: 'highest',
      page: '1',
    });
    expect(result.category).toBe('Dining Out');
    expect(result.sort).toBe('highest');
    expect(result.items.every((t) => t.category === 'Dining Out')).toBe(true);
    for (let i = 1; i < result.items.length; i++) {
      expect(result.items[i - 1].amount).toBeGreaterThanOrEqual(
        result.items[i].amount,
      );
    }
  });

  it('uses defaults for empty params', () => {
    const result = queryTransactions(txs);
    expect(result).toMatchObject({
      page: 1,
      totalPages: 5,
      totalItems: 49,
      sort: 'latest',
      category: 'all',
      search: '',
    });
  });
});
