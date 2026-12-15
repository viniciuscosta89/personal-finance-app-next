import { toCents } from '@/lib/finance/money';
import {
  type Balance,
  type Budget,
  type Category,
  type FinanceData,
  type Pot,
  RawData,
  type RawTransaction,
  type Transaction,
} from './schema';

/** `'Dining Out'` → `'dining-out'`. Lowercase, no accents, symbols → `-`. */
export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function budgetId(category: Category): string {
  return `budget-${slugify(category)}`;
}

export function potId(name: string): string {
  return `pot-${slugify(name)}`;
}

/** 32-bit FNV-1a hash as an 8-char hex string. */
function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Deterministic id from the transaction content (amount in cents). */
export function transactionId(
  t: Pick<Transaction, 'name' | 'date' | 'amount'>,
): string {
  return `tx-${fnv1a(`${t.name}|${t.date}|${t.amount}`)}`;
}

/**
 * Appends `-2`, `-3`… to ids that were already taken, in input order, so the
 * result is deterministic.
 */
export function dedupeIds(ids: ReadonlyArray<string>): string[] {
  const seen = new Map<string, number>();
  return ids.map((id) => {
    const count = (seen.get(id) ?? 0) + 1;
    seen.set(id, count);
    return count === 1 ? id : `${id}-${count}`;
  });
}

/** `'./assets/images/avatars/x.jpg'` → `'/images/avatars/x.jpg'`. */
export function normalizeAvatar(path: string): string {
  if (path.startsWith('./assets/images/')) {
    return `/images/${path.slice('./assets/images/'.length)}`;
  }
  return path;
}

function normalizeTransactions(raw: ReadonlyArray<RawTransaction>) {
  const base = raw.map((t) => ({
    name: t.name,
    avatar: normalizeAvatar(t.avatar),
    category: t.category,
    date: t.date,
    amount: toCents(t.amount),
    recurring: t.recurring,
  }));
  const ids = dedupeIds(base.map(transactionId));
  return base.map((t, index): Transaction => ({ id: ids[index], ...t }));
}

/** Validates the raw `data.json` and converts it into normalized app data. */
export function normalizeData(input: unknown): FinanceData {
  const raw = RawData.parse(input);

  const balance: Balance = {
    id: 'balance',
    current: toCents(raw.balance.current),
    income: toCents(raw.balance.income),
    expenses: toCents(raw.balance.expenses),
  };

  const budgets = raw.budgets.map((b): Budget => ({
    id: budgetId(b.category),
    category: b.category,
    maximum: toCents(b.maximum),
    theme: b.theme,
  }));
  const budgetIds = new Set<string>();
  for (const b of budgets) {
    if (budgetIds.has(b.id)) {
      throw new Error(`Duplicate budget for category "${b.category}".`);
    }
    budgetIds.add(b.id);
  }

  const potIds = dedupeIds(raw.pots.map((p) => potId(p.name)));
  const pots = raw.pots.map((p, index): Pot => ({
    id: potIds[index],
    name: p.name,
    target: toCents(p.target),
    total: toCents(p.total),
    theme: p.theme,
  }));

  return {
    balance,
    transactions: normalizeTransactions(raw.transactions),
    budgets,
    pots,
  };
}
