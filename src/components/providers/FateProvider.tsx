'use client';

import {
  type AppFateClient,
  createFateClient,
  createMemoryFateClient,
} from '@/lib/fate/client';
import { ensureSeeded } from '@/lib/fate/seed';
import { createContext, type ReactNode, use, useState } from 'react';
import { FateClient } from 'react-fate';

/** Returns the promise data blocks wait on (restore + seed). */
type GetReady = () => Promise<void>;

type FateState = { client: AppFateClient; getReady: GetReady | null };

const ReadyContext = createContext<GetReady | null>(null);

const RESOLVED = Promise.resolve();
const getResolved: GetReady = () => RESOLVED;

let browserState: FateState | undefined;

/**
 * One persisted client per browser tab, created lazily (never at module
 * scope, which also runs during SSR). Shared across re-mounts and React
 * StrictMode double renders so IndexedDB is opened once.
 *
 * Seeding starts right away. If it fails, the cached promise is dropped so
 * the next `getReady()` (e.g. after the ErrorBoundary's "Try again") runs
 * `ensureSeeded` again instead of re-throwing the old error forever.
 */
function getBrowserState(): FateState {
  if (!browserState) {
    const client = createFateClient();
    let ready: Promise<void> | undefined;
    const getReady: GetReady = () => {
      if (!ready) {
        const attempt = ensureSeeded(client);
        ready = attempt;
        // Handles the rejection here (no unhandled rejection on pages without
        // data blocks) while consumers still receive it through `use()`.
        attempt.catch((error: unknown) => {
          if (ready === attempt) {
            ready = undefined;
          }
          console.error('Failed to load the local data store.', error);
        });
      }
      return ready;
    };
    // Start restoring and seeding right away; errors are handled above.
    void getReady();
    browserState = { client, getReady };
  }
  return browserState;
}

/**
 * Provides the fate client to the page content.
 *
 * It never blocks rendering: the sidebar, titles and other RSC content render
 * on the server as usual. During SSR a throwaway in-memory client satisfies
 * the provider; data blocks are wrapped in `ClientOnly` + `Suspense` and call
 * `useFateReady()` to suspend until IndexedDB is restored and seeded.
 */
export default function FateProvider({ children }: { children: ReactNode }) {
  const [state] = useState<FateState>(() =>
    typeof window === 'undefined'
      ? { client: createMemoryFateClient(), getReady: null }
      : getBrowserState(),
  );

  return (
    <ReadyContext value={state.getReady}>
      <FateClient client={state.client}>{children}</FateClient>
    </ReadyContext>
  );
}

/** Suspends until the persisted store is restored and seeded. Client-only. */
export function useFateReady() {
  const getReady = use(ReadyContext);
  if (!getReady) {
    throw new Error(
      'useFateReady() must run in the browser, inside <FateProvider> and <ClientOnly>.',
    );
  }
  use(getReady());
}

/** Test helper: provides an already seeded client. */
export function TestFateProvider({
  client,
  children,
}: {
  client: AppFateClient;
  children: ReactNode;
}) {
  return (
    <ReadyContext value={getResolved}>
      <FateClient client={client}>{children}</FateClient>
    </ReadyContext>
  );
}
