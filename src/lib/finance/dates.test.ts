import { seedData } from '@/lib/data/seed-data';
import { describe, expect, it } from 'vite-plus/test';
import {
  currentMonth,
  formatTxDate,
  isSameMonth,
  latestTransactionDate,
} from './dates';

const txs = seedData.transactions;

describe('dates', () => {
  it('uses the latest transaction as the reference date', () => {
    const latest = latestTransactionDate(txs);
    expect(latest.toISOString()).toBe('2024-08-19T20:23:11.000Z');
    expect(latest.getUTCFullYear()).toBe(2024);
    expect(latest.getUTCMonth()).toBe(7);
    expect(latest.getUTCDate()).toBe(19);
  });

  it('derives the current month (August 2024)', () => {
    expect(currentMonth(txs)).toEqual({ year: 2024, month: 8 });
  });

  it('compares months in UTC', () => {
    const august = { year: 2024, month: 8 };
    expect(isSameMonth('2024-08-01T00:00:00Z', august)).toBe(true);
    expect(isSameMonth('2024-08-31T23:59:59Z', august)).toBe(true);
    expect(isSameMonth('2024-07-31T23:59:59Z', august)).toBe(false);
    expect(isSameMonth('2023-08-15T12:00:00Z', august)).toBe(false);
  });

  it('formats transaction dates', () => {
    expect(formatTxDate('2024-08-19T14:23:11Z')).toBe('19 Aug 2024');
    expect(formatTxDate('2024-08-01T00:30:00Z')).toBe('1 Aug 2024');
  });
});
