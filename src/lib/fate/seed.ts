import type { FinanceData } from '@/lib/data/schema';
import { type AppFateClient, PERSISTENCE_KEY } from './client';
import { SEED_VERSION } from './mutations';
import { MetaView } from './views';

async function needsSeed(client: AppFateClient): Promise<boolean> {
  const { meta } = await client.request({ meta: { view: MetaView } });
  const { data } = await client.readView(MetaView, meta);
  return !data.seededAt || data.version < SEED_VERSION;
}

/**
 * Seeds the store from `data.json` once.
 *
 * - Waits for persistence to restore IndexedDB first, otherwise we would seed
 *   on top of data that is about to be restored.
 * - Serializes the first seed across tabs with the Web Locks API (when
 *   available) and re-checks `Meta` inside the lock. The `app.seed` mutation
 *   also checks `Meta.seededAt` itself, so a race without locks still cannot
 *   duplicate records.
 * - The seed data (data.json + zod validation) is loaded with a dynamic
 *   import, so it stays out of the shared bundle and off the server, and is
 *   only downloaded when a seed is actually needed.
 */
export async function ensureSeeded(
  client: AppFateClient,
  data?: FinanceData,
): Promise<void> {
  await client.persistence?.ready;
  if (!(await needsSeed(client))) {
    return;
  }

  const seed = async () => {
    if (!(await needsSeed(client))) {
      return;
    }
    const seedData = data ?? (await import('@/lib/data/seed-data')).seedData;
    // Client mutations reject when the resolver throws.
    await client.mutations.app.seed({ input: { data: seedData } });
  };

  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (locks) {
    await locks.request(`${PERSISTENCE_KEY}:seed`, seed);
  } else {
    await seed();
  }
}
