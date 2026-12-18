import { describe, expect, it } from 'vite-plus/test';
import rawJson from './data.json';
import {
  budgetId,
  dedupeIds,
  normalizeAvatar,
  normalizeData,
  potId,
  slugify,
  transactionId,
} from './normalize';
import { RawData, RawTransaction } from './schema';

describe('slugify', () => {
  it('lowercases, strips accents and replaces symbols with dashes', () => {
    expect(slugify('Dining Out')).toBe('dining-out');
    expect(slugify('Personal Care')).toBe('personal-care');
    expect(slugify('  Café & Bar!  ')).toBe('cafe-bar');
  });

  it('builds budget and pot ids', () => {
    expect(budgetId('Dining Out')).toBe('budget-dining-out');
    expect(potId('Concert Ticket')).toBe('pot-concert-ticket');
  });
});

describe('normalizeAvatar', () => {
  it('maps the starter-code path to the public folder', () => {
    expect(normalizeAvatar('./assets/images/avatars/emma-richardson.jpg')).toBe(
      '/images/avatars/emma-richardson.jpg',
    );
  });

  it('keeps already normalized paths', () => {
    expect(normalizeAvatar('/images/avatars/emma-richardson.jpg')).toBe(
      '/images/avatars/emma-richardson.jpg',
    );
  });
});

describe('transactionId', () => {
  const tx = { name: 'Emma', date: '2024-08-19T14:23:11Z', amount: 7550 };

  it('is stable for the same content', () => {
    expect(transactionId(tx)).toBe(transactionId({ ...tx }));
    expect(transactionId(tx)).toMatch(/^tx-[0-9a-f]{8}$/);
  });

  it('changes when the content changes', () => {
    expect(transactionId(tx)).not.toBe(transactionId({ ...tx, amount: 7551 }));
  });

  it('suffixes collisions in input order', () => {
    expect(dedupeIds(['a', 'b', 'a', 'a'])).toEqual(['a', 'b', 'a-2', 'a-3']);
  });
});

describe('normalizeData', () => {
  const data = normalizeData(rawJson);

  it('normalizes the whole data.json', () => {
    expect(data.transactions).toHaveLength(49);
    expect(data.budgets).toHaveLength(4);
    expect(data.pots).toHaveLength(5);
    expect(data.balance).toEqual({
      id: 'balance',
      current: 483600,
      income: 381425,
      expenses: 170050,
    });
  });

  it('generates unique ids', () => {
    for (const items of [data.transactions, data.budgets, data.pots]) {
      const ids = items.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('converts money to integer cents', () => {
    expect(data.transactions[0]).toMatchObject({
      name: 'Emma Richardson',
      amount: 7550,
      avatar: '/images/avatars/emma-richardson.jpg',
    });
    expect(data.budgets[0]).toMatchObject({
      id: 'budget-entertainment',
      maximum: 5000,
    });
    expect(data.pots[0]).toMatchObject({
      id: 'pot-savings',
      target: 200000,
      total: 15900,
    });
    for (const t of data.transactions) {
      expect(Number.isInteger(t.amount)).toBe(true);
    }
  });

  it('is deterministic across runs', () => {
    expect(normalizeData(rawJson)).toEqual(data);
  });

  it('rejects duplicate budget categories', () => {
    const raw = structuredClone(rawJson);
    raw.budgets.push(raw.budgets[0]);
    expect(() => normalizeData(raw)).toThrow(/Duplicate budget/);
  });
});

describe('schemas', () => {
  it('rejects an invalid category', () => {
    const result = RawTransaction.safeParse({
      ...rawJson.transactions[0],
      category: 'Gambling',
    });
    expect(result.success).toBe(false);
  });

  it('rejects an invalid theme', () => {
    const raw = structuredClone(rawJson);
    raw.pots[0].theme = 'green';
    expect(RawData.safeParse(raw).success).toBe(false);
  });

  it('accepts data.json', () => {
    expect(RawData.safeParse(rawJson).success).toBe(true);
  });
});
