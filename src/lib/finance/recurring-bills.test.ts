import type { Transaction } from '@/lib/data/schema';
import { seedData } from '@/lib/data/seed-data';
import { describe, expect, it } from 'vite-plus/test';
import {
  billStatus,
  recurringBills,
  recurringBillsSummary,
  searchBills,
  sortBills,
} from './recurring-bills';

const txs = seedData.transactions;
const ref = new Date('2024-08-19T20:23:11Z');

describe('recurringBills', () => {
  it('returns one bill per vendor from the latest occurrence', () => {
    const bills = recurringBills(txs);
    const names = bills.map((b) => b.name);
    expect(new Set(names).size).toBe(names.length);
    expect(bills).toHaveLength(8);

    const elevate = bills.find((b) => b.name === 'Elevate Education');
    expect(elevate).toMatchObject({
      amount: 5000,
      dueDay: 4,
      lastDate: '2024-08-04T11:15:22Z',
    });
  });
});

describe('billStatus', () => {
  const statusOf = (name: string) => {
    const bill = recurringBills(txs).find((b) => b.name === name);
    if (!bill) {
      throw new Error(name);
    }
    return billStatus(bill, txs, ref);
  };

  it('classifies the seed bills on 2024-08-19', () => {
    expect(statusOf('Spark Electric Solutions')).toBe('paid');
    expect(statusOf('Serenity Spa & Wellness')).toBe('paid');
    expect(statusOf('Elevate Education')).toBe('paid');
    expect(statusOf('Pixel Playground')).toBe('paid');
    expect(statusOf('Nimbus Data Storage')).toBe('due-soon');
    expect(statusOf('ByteWise')).toBe('due-soon');
    expect(statusOf('EcoFuel Energy')).toBe('upcoming');
    expect(statusOf('Aqua Flow Utilities')).toBe('upcoming');
  });

  it('treats day 24 as due soon and day 25 as upcoming (ref day 19)', () => {
    expect(billStatus({ name: 'A', dueDay: 24 }, [], ref)).toBe('due-soon');
    expect(billStatus({ name: 'A', dueDay: 25 }, [], ref)).toBe('upcoming');
    expect(billStatus({ name: 'A', dueDay: 20 }, [], ref)).toBe('due-soon');
    expect(billStatus({ name: 'A', dueDay: 19 }, [], ref)).toBe('upcoming');
  });

  it('is paid only by a payment on or before the reference day', () => {
    const later: Transaction = {
      id: 't',
      name: 'A',
      avatar: '',
      category: 'Bills',
      date: '2024-08-20T00:00:00Z',
      amount: -1000,
      recurring: true,
    };
    expect(billStatus({ name: 'A', dueDay: 20 }, [later], ref)).toBe(
      'due-soon',
    );
    const earlier = { ...later, date: '2024-08-18T00:00:00Z' };
    expect(billStatus({ name: 'A', dueDay: 18 }, [earlier], ref)).toBe('paid');
  });
});

describe('recurringBillsSummary', () => {
  it('matches the design totals', () => {
    expect(recurringBillsSummary(txs)).toEqual({
      paid: { count: 4, total: 19000 },
      upcoming: { count: 4, total: 19498 },
      dueSoon: { count: 2, total: 5998 },
      totalBills: 38498,
    });
  });
});

describe('sortBills / searchBills', () => {
  const bills = recurringBills(txs);

  it('latest = earliest day of the month first', () => {
    expect(sortBills(bills, 'latest').map((b) => b.dueDay)).toEqual([
      2, 3, 4, 11, 21, 23, 29, 30,
    ]);
    expect(sortBills(bills, 'oldest')[0].dueDay).toBe(30);
  });

  it('sorts by name and amount', () => {
    expect(sortBills(bills, 'a-z')[0].name).toBe('Aqua Flow Utilities');
    expect(sortBills(bills, 'z-a')[0].name).toBe('Spark Electric Solutions');
    expect(sortBills(bills, 'highest')[0].amount).toBe(10000);
    expect(sortBills(bills, 'lowest')[0].amount).toBe(999);
  });

  it('searches by name', () => {
    expect(searchBills(bills, 'spark').map((b) => b.name)).toEqual([
      'Spark Electric Solutions',
    ]);
  });
});
