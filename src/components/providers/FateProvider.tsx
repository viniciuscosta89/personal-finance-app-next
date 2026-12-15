'use client';

import {
  type AppFateClient,
  createFateClient,
  createMemoryFateClient,
} from '@/lib/fate/client';
import { ensureSeeded } from '@/lib/fate/seed';
import { createContext, type ReactNode, use, useState } from 'react';
import { FateClient } from 'react-fate';

type FateState = { client: AppFateClient; ready: Promise<void> | null };

const ReadyContext = createContext<Promise<void> | null>(null);

const RESOLVED = Promise.resolve();

let browserState: FateState | undefined;

/**
 * One persisted client per browser tab, created lazily (never at module
 * scope, which also runs during SSR). Shared across re-mounts and React
 * StrictMode double renders so IndexedDB is opened once.
 */
function getBrowserState(): FateState {
  if (!browserState) {
    const client = createFateClient();
    browserState = { client, ready: ensureSeeded(client) };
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
      ? { client: createMemoryFateClient(), ready: null }
      : getBrowserState(),
  );

  return (
    <ReadyContext value={state.ready}>
      <FateClient client={state.client}>{children}</FateClient>
    </ReadyContext>
  );
}

/** Suspends until the persisted store is restored and seeded. Client-only. */
export function useFateReady() {
  const ready = use(ReadyContext);
  if (!ready) {
    throw new Error(
      'useFateReady() must run in the browser, inside <FateProvider> and <ClientOnly>.',
    );
  }
  use(ready);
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
    <ReadyContext value={RESOLVED}>
      <FateClient client={client}>{children}</FateClient>
    </ReadyContext>
  );
}
