import { slugify } from '@/lib/data/normalize';
import { CATEGORIES, type Category, type Transaction } from '@/lib/data/schema';

export const SORT_OPTIONS = [
  'latest',
  'oldest',
  'a-z',
  'z-a',
  'highest',
  'lowest',
] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

type Param = string | ReadonlyArray<string> | undefined | null;

function first(param: Param): string | undefined {
  return typeof param === 'string' ? param : param?.[0];
}

export function parseSort(param: Param): SortOption {
  const value = first(param)?.trim().toLowerCase();
  return SORT_OPTIONS.find((option) => option === value) ?? 'latest';
}

/** Accepts the category slug (`dining-out`) or name (`Dining Out`). */
export function parseCategory(param: Param): Category | 'all' {
  const value = first(param)?.trim();
  if (!value) {
    return 'all';
  }
  const slug = slugify(value);
  return CATEGORIES.find((category) => slugify(category) === slug) ?? 'all';
}

export function parsePage(param: Param | number): number {
  const value =
    typeof param === 'number' ? param : Number.parseInt(first(param) ?? '', 10);
  return Number.isInteger(value) && value > 0 ? value : 1;
}

/** Case-insensitive, trimmed search on the transaction name. */
export function searchTransactions<T extends Pick<Transaction, 'name'>>(
  txs: ReadonlyArray<T>,
  query: string | undefined,
): T[] {
  const needle = query?.trim().toLowerCase();
  if (!needle) {
    return [...txs];
  }
  return txs.filter((t) => t.name.toLowerCase().includes(needle));
}

export function filterByCategory(
  txs: ReadonlyArray<Transaction>,
  category: Category | 'all',
): Transaction[] {
  return category === 'all'
    ? [...txs]
    : txs.filter((t) => t.category === category);
}

const byDateDesc = (a: Transaction, b: Transaction) =>
  Date.parse(b.date) - Date.parse(a.date);
const byId = (a: Transaction, b: Transaction) =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

const comparators: Record<
  SortOption,
  (a: Transaction, b: Transaction) => number
> = {
  latest: (a, b) => byDateDesc(a, b) || byId(a, b),
  oldest: (a, b) => -byDateDesc(a, b) || byId(a, b),
  'a-z': (a, b) =>
    a.name.localeCompare(b.name, 'en') || byDateDesc(a, b) || byId(a, b),
  'z-a': (a, b) =>
    b.name.localeCompare(a.name, 'en') || byDateDesc(a, b) || byId(a, b),
  // Signed amounts: highest puts income first, lowest puts the biggest
  // expenses first.
  highest: (a, b) => b.amount - a.amount || byDateDesc(a, b) || byId(a, b),
  lowest: (a, b) => a.amount - b.amount || byDateDesc(a, b) || byId(a, b),
};

export function sortTransactions(
  txs: ReadonlyArray<Transaction>,
  sort: SortOption,
): Transaction[] {
  return [...txs].sort(comparators[sort]);
}

export type Page<T> = {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
};

/** `page` is clamped to `[1, totalPages]`; `totalPages` is at least 1. */
export function paginate<T>(
  items: ReadonlyArray<T>,
  page: number,
  perPage = 10,
): Page<T> {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
  const start = (current - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    page: current,
    totalPages,
    totalItems,
  };
}

export type TransactionQueryParams = {
  search?: Param;
  sort?: Param;
  category?: Param;
  page?: Param | number;
};

export type TransactionQueryResult = Page<Transaction> & {
  search: string;
  sort: SortOption;
  category: Category | 'all';
};

/** Search → filter → sort → paginate, from raw `searchParams` values. */
export function queryTransactions(
  txs: ReadonlyArray<Transaction>,
  params: TransactionQueryParams = {},
  perPage = 10,
): TransactionQueryResult {
  const search = first(params.search)?.trim() ?? '';
  const sort = parseSort(params.sort);
  const category = parseCategory(params.category);
  const filtered = filterByCategory(searchTransactions(txs, search), category);
  return {
    ...paginate(
      sortTransactions(filtered, sort),
      parsePage(params.page),
      perPage,
    ),
    search,
    sort,
    category,
  };
}
