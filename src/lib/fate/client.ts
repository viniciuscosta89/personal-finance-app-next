/**
 * fate client factory.
 *
 * Notes on the real fate API (react-fate / @nkzw/fate 2.8) vs. the plan:
 * - Client roots are single records (`{ id, type }`) or `clientQuery`
 *   lookups; there are no list roots. The `transactions`/`budgets`/`pots`
 *   lists live on a `Finance` record (root `finance`, id `main`) as `list()`
 *   relationships, and mutations keep them in sync with `store.append` /
 *   `store.remove`.
 * - Every client type needs `defaults(id)`: `store.create` merges the given
 *   fields over the defaults. Singletons (`Balance`, `Meta`, `Finance`) exist
 *   implicitly with their defaults until written.
 * - `dataView` declares the stored fields of a type (used by the schema);
 *   components select fields with `view<Entity>()` (see `views.ts`).
 * - Persistence: `createPersistence` comes from `@nkzw/fate/persistence`, and
 *   the client exposes `client.persistence.ready` (a promise) which resolves
 *   once IndexedDB has been restored. `ensureSeeded` awaits it.
 * - Mutations are called as `client.mutations.pot.deposit({ input })`. When
 *   a client resolver throws (including zod input validation), the returned
 *   promise rejects with that error (see `fate.test.ts`).
 */
import { createIndexedDBStorage } from '@nkzw/fate-indexeddb';
import { createPersistence } from '@nkzw/fate/persistence';
import { createClient } from 'react-fate';
import { defineMutations } from './mutations';
import { schema } from './schema';

export const PERSISTENCE_KEY = 'personal-finance-app';

/**
 * Creates the browser client, persisted in IndexedDB. Never call this at
 * module scope: modules are also evaluated during SSR, where there is no
 * IndexedDB.
 */
export function createFateClient() {
  return createClient({
    persistence: createPersistence({
      key: PERSISTENCE_KEY,
      storage: createIndexedDBStorage(),
    }),
  }).registerClientSchema(schema, defineMutations);
}

/** In-memory client without persistence (SSR placeholder). */
export function createMemoryFateClient() {
  return createClient().registerClientSchema(schema, defineMutations);
}

/** In-memory client for tests. */
export const createTestFateClient = createMemoryFateClient;

export type AppFateClient = ReturnType<typeof createMemoryFateClient>;

declare module '@nkzw/fate' {
  interface ClientRegistration {
    client: AppFateClient;
  }
}
