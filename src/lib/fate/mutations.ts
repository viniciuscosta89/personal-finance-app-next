import { budgetId, potId } from '@/lib/data/normalize';
import {
  type FinanceData,
  categorySchema,
  themeSchema,
} from '@/lib/data/schema';
import { applyDelete, applyDeposit, applyWithdraw } from '@/lib/finance/pots';
import type { ClientMutationBuilder } from 'react-fate';
import { z } from 'zod';
import type { schema } from './schema';

/** Bump when the seed data changes so existing stores get re-seeded. */
export const SEED_VERSION = 1;

const FINANCE_ID = 'main';
const BALANCE_ID = 'balance';
const META_ID = 'meta';

const cents = z.number().int('Amounts must be whole cents.');
const positiveCents = cents.positive('Amount must be greater than zero.');
const id = z.string().min(1);
const name = z.string().trim().min(1, 'Name is required.').max(30);

const budgetCreateInput = z.object({
  category: categorySchema,
  maximum: positiveCents,
  theme: themeSchema,
});
const budgetUpdateInput = z.object({
  id,
  category: categorySchema.optional(),
  maximum: positiveCents.optional(),
  theme: themeSchema.optional(),
});
const potCreateInput = z.object({
  name,
  target: positiveCents,
  theme: themeSchema,
});
const potUpdateInput = z.object({
  id,
  name: name.optional(),
  target: positiveCents.optional(),
  theme: themeSchema.optional(),
});
const byIdInput = z.object({ id });
const moneyMoveInput = z.object({ id, amount: positiveCents });
const seedInput = z.object({ data: z.custom<FinanceData>() });

type Empty = Record<never, never>;
type Builder = ClientMutationBuilder<Empty, Empty, typeof schema>;

type Store = Parameters<
  Parameters<Builder['mutation']>[1]['resolve']
>[0]['store'];

/** Whether another pot (other than `exceptId`) already uses this name. */
function isPotNameTaken(store: Store, potName: string, exceptId?: string) {
  const wanted = potName.trim().toLowerCase();
  const finance = store.get('Finance', FINANCE_ID, ['pots']);
  return (finance?.pots ?? []).some(
    (ref) =>
      ref.id !== exceptId &&
      store.get('Pot', ref.id, ['name'])?.name?.trim().toLowerCase() === wanted,
  );
}

/**
 * Client mutations. Every amount is integer cents. Inputs are validated with
 * zod; invalid input or broken rules throw an `Error` with a clear message.
 */
export const defineMutations = (builder: Builder) => ({
  'budget.create': builder.mutation('Budget', {
    input: budgetCreateInput,
    resolve: ({ input, store }) => {
      // Budgets keep their id when their category changes, so uniqueness is
      // checked against the categories of the existing budgets, not the id.
      const finance = store.get('Finance', FINANCE_ID, ['budgets']);
      const taken = (finance?.budgets ?? []).some(
        (ref) =>
          store.get('Budget', ref.id, ['category'])?.category ===
          input.category,
      );
      if (taken) {
        throw new Error(`There is already a budget for ${input.category}.`);
      }
      // The deterministic id may still belong to a budget that was moved to
      // another category: suffix it like pot ids.
      const baseId = budgetId(input.category);
      let newId = baseId;
      for (let n = 2; store.has('Budget', newId); n++) {
        newId = `${baseId}-${n}`;
      }
      const budget = store.create('Budget', { id: newId, ...input });
      store.append('Finance', FINANCE_ID, 'budgets', newId);
      return budget;
    },
  }),

  'budget.update': builder.mutation('Budget', {
    input: budgetUpdateInput,
    resolve: ({ input: { id: budgetIdToUpdate, ...patch }, store }) => {
      const current = store.get('Budget', budgetIdToUpdate, ['category']);
      if (!current) {
        throw new Error('Budget not found.');
      }
      if (patch.category && patch.category !== current.category) {
        const finance = store.get('Finance', FINANCE_ID, ['budgets']);
        const taken = (finance?.budgets ?? []).some((ref) => {
          if (ref.id === budgetIdToUpdate) {
            return false;
          }
          return (
            store.get('Budget', ref.id, ['category'])?.category ===
            patch.category
          );
        });
        if (taken) {
          throw new Error(`There is already a budget for ${patch.category}.`);
        }
      }
      // The id stays the same even if the category changes: deterministic
      // ids only matter at creation time.
      return store.update('Budget', budgetIdToUpdate, patch);
    },
  }),

  'budget.delete': builder.mutation('Budget', {
    input: byIdInput,
    resolve: ({ input, store }) => {
      if (!store.has('Budget', input.id)) {
        throw new Error('Budget not found.');
      }
      store.remove('Finance', FINANCE_ID, 'budgets', input.id);
      store.delete('Budget', input.id);
      return { id: input.id };
    },
  }),

  'pot.create': builder.mutation('Pot', {
    input: potCreateInput,
    resolve: ({ input, store }) => {
      if (isPotNameTaken(store, input.name)) {
        throw new Error(`There is already a pot named ${input.name}.`);
      }
      // The deterministic id may still belong to a renamed pot.
      const baseId = potId(input.name);
      let newId = baseId;
      for (let n = 2; store.has('Pot', newId); n++) {
        newId = `${baseId}-${n}`;
      }
      const pot = store.create('Pot', { id: newId, ...input, total: 0 });
      store.append('Finance', FINANCE_ID, 'pots', newId);
      return pot;
    },
  }),

  'pot.update': builder.mutation('Pot', {
    input: potUpdateInput,
    resolve: ({ input: { id: potIdToUpdate, ...patch }, store }) => {
      const current = store.get('Pot', potIdToUpdate, ['total']);
      if (!current) {
        throw new Error('Pot not found.');
      }
      if (patch.name && isPotNameTaken(store, patch.name, potIdToUpdate)) {
        throw new Error(`There is already a pot named ${patch.name}.`);
      }
      if (patch.target !== undefined && patch.target < (current.total ?? 0)) {
        throw new Error(
          'The target cannot be lower than the amount already saved.',
        );
      }
      return store.update('Pot', potIdToUpdate, patch);
    },
  }),

  'pot.delete': builder.mutation('Pot', {
    input: byIdInput,
    resolve: ({ input, store }) => {
      const pot = store.get('Pot', input.id, ['total']);
      if (!pot) {
        throw new Error('Pot not found.');
      }
      const balance = store.get('Balance', BALANCE_ID, ['current']);
      const next = applyDelete(
        { total: pot.total ?? 0 },
        { current: balance?.current ?? 0 },
      );
      store.patch('Balance', BALANCE_ID, next);
      store.remove('Finance', FINANCE_ID, 'pots', input.id);
      store.delete('Pot', input.id);
      return { id: input.id };
    },
  }),

  'pot.deposit': builder.mutation('Pot', {
    input: moneyMoveInput,
    resolve: ({ input, store }) => {
      const pot = store.get('Pot', input.id, ['total']);
      if (!pot) {
        throw new Error('Pot not found.');
      }
      const balance = store.get('Balance', BALANCE_ID, ['current']);
      const next = applyDeposit(
        { total: pot.total ?? 0 },
        { current: balance?.current ?? 0 },
        input.amount,
      );
      store.patch('Balance', BALANCE_ID, { current: next.current });
      return store.update('Pot', input.id, { total: next.total });
    },
  }),

  'pot.withdraw': builder.mutation('Pot', {
    input: moneyMoveInput,
    resolve: ({ input, store }) => {
      const pot = store.get('Pot', input.id, ['total']);
      if (!pot) {
        throw new Error('Pot not found.');
      }
      const balance = store.get('Balance', BALANCE_ID, ['current']);
      const next = applyWithdraw(
        { total: pot.total ?? 0 },
        { current: balance?.current ?? 0 },
        input.amount,
      );
      store.patch('Balance', BALANCE_ID, { current: next.current });
      return store.update('Pot', input.id, { total: next.total });
    },
  }),

  /**
   * Seeds the store. Records are only written on the first seed
   * (`Meta.seededAt === null`), so running it again never duplicates data and
   * never brings back pots/budgets the user deleted.
   *
   * When `SEED_VERSION` is bumped, existing stores only get their version
   * updated: add explicit, targeted migrations in the hook below instead
   * of re-running the whole seed.
   */
  'app.seed': builder.mutation('Meta', {
    input: seedInput,
    resolve: ({ input: { data }, store }) => {
      const meta = store.get('Meta', META_ID, ['seededAt', 'version']);

      if (meta?.seededAt) {
        // Hook for future seed migrations, e.g.
        // `if ((meta.version ?? 0) < 2) { ...targeted store writes... }`.
        // There are none yet (SEED_VERSION = 1).
        return store.update('Meta', META_ID, { version: SEED_VERSION });
      }

      for (const transaction of data.transactions) {
        store.create('Transaction', transaction);
      }
      for (const budget of data.budgets) {
        store.create('Budget', budget);
      }
      for (const pot of data.pots) {
        store.create('Pot', pot);
      }
      store.append(
        'Finance',
        FINANCE_ID,
        'transactions',
        ...data.transactions.map((t) => t.id),
      );
      store.append(
        'Finance',
        FINANCE_ID,
        'budgets',
        ...data.budgets.map((b) => b.id),
      );
      store.append(
        'Finance',
        FINANCE_ID,
        'pots',
        ...data.pots.map((p) => p.id),
      );
      const { current, income, expenses } = data.balance;
      store.patch('Balance', BALANCE_ID, { current, income, expenses });

      return store.update('Meta', META_ID, {
        seededAt: new Date().toISOString(),
        version: SEED_VERSION,
      });
    },
  }),
});
