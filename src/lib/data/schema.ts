import { z } from 'zod';

export const CATEGORIES = [
  'Entertainment',
  'Bills',
  'Groceries',
  'Dining Out',
  'Transportation',
  'Personal Care',
  'Education',
  'Lifestyle',
  'Shopping',
  'General',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const categorySchema = z.enum(CATEGORIES);
export const themeSchema = z.string().regex(/^#[0-9a-f]{6}$/i);

/* Raw shapes, exactly as they appear in `data.json` (dollars as floats). */

export const RawTransaction = z.object({
  avatar: z.string().min(1),
  name: z.string().min(1),
  category: categorySchema,
  date: z.iso.datetime(),
  amount: z.number(),
  recurring: z.boolean(),
});
export type RawTransaction = z.infer<typeof RawTransaction>;

export const RawBudget = z.object({
  category: categorySchema,
  maximum: z.number().positive(),
  theme: themeSchema,
});
export type RawBudget = z.infer<typeof RawBudget>;

export const RawPot = z.object({
  name: z.string().min(1),
  target: z.number().positive(),
  total: z.number().nonnegative(),
  theme: themeSchema,
});
export type RawPot = z.infer<typeof RawPot>;

export const RawBalance = z.object({
  current: z.number(),
  income: z.number(),
  expenses: z.number(),
});
export type RawBalance = z.infer<typeof RawBalance>;

export const RawData = z.object({
  balance: RawBalance,
  transactions: z.array(RawTransaction),
  budgets: z.array(RawBudget),
  pots: z.array(RawPot),
});
export type RawData = z.infer<typeof RawData>;

/* Normalized app types. All money values are integer cents. */

export type Transaction = {
  id: string;
  name: string;
  avatar: string;
  category: Category;
  /** ISO 8601 date in UTC. */
  date: string;
  /** Cents. Negative = expense, positive = income. */
  amount: number;
  recurring: boolean;
};

export type Budget = {
  id: string;
  category: Category;
  /** Cents. */
  maximum: number;
  theme: string;
};

export type Pot = {
  id: string;
  name: string;
  /** Cents. */
  target: number;
  /** Cents. */
  total: number;
  theme: string;
};

export type Balance = {
  id: 'balance';
  /** Cents. */
  current: number;
  /** Cents. */
  income: number;
  /** Cents. */
  expenses: number;
};

export type FinanceData = {
  balance: Balance;
  transactions: Transaction[];
  budgets: Budget[];
  pots: Pot[];
};
