import { seedData } from '@/lib/data/seed-data';
import { describe, expect, it } from 'vite-plus/test';
import { createFateClient, createTestFateClient } from './client';
import { ensureSeeded } from './seed';
import { BalanceView, FinanceView, PotView } from './views';

async function readFinance(client: ReturnType<typeof createTestFateClient>) {
  const { finance } = await client.request({ finance: { view: FinanceView } });
  return (await client.readView(FinanceView, finance)).data;
}

async function readBalance(client: ReturnType<typeof createTestFateClient>) {
  const { balance } = await client.request({ balance: { view: BalanceView } });
  return (await client.readView(BalanceView, balance)).data;
}

async function readPot(
  client: ReturnType<typeof createTestFateClient>,
  id: string,
) {
  const { pot } = await client.request({
    pot: { args: { id }, view: PotView },
  });
  return pot ? (await client.readView(PotView, pot)).data : null;
}

describe('fate client', () => {
  it('seeds once and keeps the lists free of duplicates', async () => {
    const client = createTestFateClient();
    await ensureSeeded(client);
    await ensureSeeded(client);

    const finance = await readFinance(client);
    expect(finance.transactions.items).toHaveLength(49);
    expect(finance.budgets.items).toHaveLength(4);
    expect(finance.pots.items).toHaveLength(5);

    const balance = await readBalance(client);
    expect(balance).toMatchObject({
      current: 483600,
      income: 381425,
      expenses: 170050,
    });
  });

  it('moves money between the balance and pots', async () => {
    const client = createTestFateClient();
    await ensureSeeded(client);
    const savings = seedData.pots[0];

    await client.mutations.pot.deposit({
      input: { id: savings.id, amount: 10000 },
    });
    expect((await readBalance(client)).current).toBe(473600);
    expect((await readPot(client, savings.id))?.total).toBe(
      savings.total + 10000,
    );

    await client.mutations.pot.withdraw({
      input: { id: savings.id, amount: 5000 },
    });
    expect((await readBalance(client)).current).toBe(478600);

    await client.mutations.pot.delete({ input: { id: savings.id } });
    expect((await readBalance(client)).current).toBe(
      478600 + savings.total + 5000,
    );
    expect(await readPot(client, savings.id)).toBeNull();
    expect((await readFinance(client)).pots.items).toHaveLength(4);
  });

  it('rejects invalid pot operations without changing state', async () => {
    const client = createTestFateClient();
    await ensureSeeded(client);
    const savings = seedData.pots[0];

    await expect(
      client.mutations.pot.withdraw({
        input: { id: savings.id, amount: savings.total + 1 },
      }),
    ).rejects.toThrow('Amount exceeds the money saved in this pot.');
    await expect(
      client.mutations.pot.deposit({
        input: { id: savings.id, amount: 483601 },
      }),
    ).rejects.toThrow('Amount exceeds the current balance.');
    await expect(
      client.mutations.pot.deposit({ input: { id: savings.id, amount: 0 } }),
    ).rejects.toThrow();

    expect((await readBalance(client)).current).toBe(483600);
    expect((await readPot(client, savings.id))?.total).toBe(savings.total);
  });

  it('creates, updates and deletes budgets and pots', async () => {
    const client = createTestFateClient();
    await ensureSeeded(client);

    await client.mutations.budget.create({
      input: { category: 'Groceries', maximum: 20000, theme: '#277C78' },
    });
    await expect(
      client.mutations.budget.create({
        input: { category: 'Groceries', maximum: 100, theme: '#277C78' },
      }),
    ).rejects.toThrow('There is already a budget for Groceries.');
    expect((await readFinance(client)).budgets.items).toHaveLength(5);

    // Changing the category keeps the id.
    await client.mutations.budget.update({
      input: { id: 'budget-groceries', category: 'Shopping' },
    });
    await expect(
      client.mutations.budget.update({
        input: { id: 'budget-groceries', category: 'Bills' },
      }),
    ).rejects.toThrow('There is already a budget for Bills.');
    await client.mutations.budget.delete({ input: { id: 'budget-groceries' } });
    expect((await readFinance(client)).budgets.items).toHaveLength(4);

    // Renaming frees the name, but the deterministic id stays taken.
    await client.mutations.pot.update({
      input: { id: 'pot-savings', name: 'Rainy Day' },
    });
    await client.mutations.pot.create({
      input: { name: 'Savings', target: 1000, theme: '#277C78' },
    });
    const pots = (await readFinance(client)).pots.items;
    expect(pots.map(({ node }) => node.id)).toContain('pot-savings-2');
    expect((await readPot(client, 'pot-savings-2'))?.total).toBe(0);
  });

  it('keeps pot names unique and targets above the saved amount', async () => {
    const client = createTestFateClient();
    await ensureSeeded(client);

    await expect(
      client.mutations.pot.create({
        input: { name: 'savings', target: 1000, theme: '#277C78' },
      }),
    ).rejects.toThrow('There is already a pot named savings.');
    await expect(
      client.mutations.pot.update({
        input: { id: 'pot-savings', name: 'Gift' },
      }),
    ).rejects.toThrow('There is already a pot named Gift.');

    // Savings has $159.00 saved.
    await expect(
      client.mutations.pot.update({
        input: { id: 'pot-savings', target: 10000 },
      }),
    ).rejects.toThrow('lower than the amount already saved');
    expect((await readPot(client, 'pot-savings'))?.target).toBe(200000);

    await client.mutations.pot.update({
      input: { id: 'pot-savings', name: 'Savings', target: 15900 },
    });
    expect((await readPot(client, 'pot-savings'))?.target).toBe(15900);
  });

  it('checks budget uniqueness by category, not by id', async () => {
    const client = createTestFateClient();
    await ensureSeeded(client);

    await client.mutations.budget.create({
      input: { category: 'Groceries', maximum: 20000, theme: '#277C78' },
    });
    // budget-groceries keeps its id but now belongs to Shopping.
    await client.mutations.budget.update({
      input: { id: 'budget-groceries', category: 'Shopping' },
    });

    await expect(
      client.mutations.budget.create({
        input: { category: 'Shopping', maximum: 100, theme: '#277C78' },
      }),
    ).rejects.toThrow('There is already a budget for Shopping.');

    // Groceries is free again; its deterministic id is taken, so it's suffixed.
    await client.mutations.budget.create({
      input: { category: 'Groceries', maximum: 100, theme: '#277C78' },
    });
    const budgets = (await readFinance(client)).budgets.items;
    expect(budgets.map(({ node }) => node.id)).toEqual(
      expect.arrayContaining(['budget-groceries', 'budget-groceries-2']),
    );
    expect(budgets).toHaveLength(6);
  });

  it('never re-creates seed records once seeded', async () => {
    const client = createTestFateClient();
    await ensureSeeded(client);
    const savings = seedData.pots[0];
    await client.mutations.pot.deposit({
      input: { id: savings.id, amount: 100 },
    });
    await client.mutations.pot.delete({ input: { id: savings.id } });
    await client.mutations.budget.delete({ input: { id: 'budget-bills' } });
    const balanceBefore = (await readBalance(client)).current;

    // Simulates a SEED_VERSION bump re-running the seed mutation.
    await client.mutations.app.seed({ input: { data: seedData } });

    expect(await readPot(client, savings.id)).toBeNull();
    const finance = await readFinance(client);
    expect(finance.pots.items).toHaveLength(4);
    expect(finance.budgets.items).toHaveLength(3);
    expect(finance.transactions.items).toHaveLength(49);
    expect((await readBalance(client)).current).toBe(balanceBefore);
  });

  it('restores persisted state from IndexedDB without re-seeding', async () => {
    const first = createFateClient();
    await ensureSeeded(first);
    await first.mutations.pot.deposit({
      input: { id: seedData.pots[0].id, amount: 100 },
    });
    await first.persistence?.flush();
    first.persistence?.dispose();

    const second = createFateClient();
    await ensureSeeded(second);
    expect((await readBalance(second)).current).toBe(483500);
    expect((await readFinance(second)).transactions.items).toHaveLength(49);
    second.persistence?.dispose();
  });
});
