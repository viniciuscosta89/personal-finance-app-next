import type { FinanceData } from '@/lib/data/schema';
import { seedData } from '@/lib/data/seed-data';
import { type AppFateClient } from './client';
import { SEED_VERSION } from './mutations';
import { MetaView } from './views';

/**
 * Seeds the store from `data.json` once. Waits for persistence to restore
 * IndexedDB first (otherwise we would seed on top of data that is about to be
 * restored), then checks the `Meta` record. Idempotent: calling it again, or
 * concurrently, does not duplicate anything.
 */
export async function ensureSeeded(
  client: AppFateClient,
  data: FinanceData = seedData,
): Promise<void> {
  await client.persistence?.ready;

  const { meta } = await client.request({ meta: { view: MetaView } });
  const current = await client.readView(MetaView, meta);
  if (current.data.seededAt && current.data.version >= SEED_VERSION) {
    return;
  }

  const { error } = await client.mutations.app.seed({ input: { data } });
  if (error) {
    throw error instanceof Error ? error : new Error(String(error));
  }
}
