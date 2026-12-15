'use client';

import ErrorBoundary from '@/components/ErrorBoundary';
import {
  type AppFateClient,
  createFateClient,
  createMemoryFateClient,
} from '@/lib/fate/client';
import { ensureSeeded } from '@/lib/fate/seed';
import { createContext, type ReactNode, use, useState } from 'react';
import { FateClient } from 'react-fate';

type Seed = (client: AppFateClient) => Promise<void>;

export type FateState = {
  client: AppFateClient;
  /**
   * Promise data blocks wait on (restore + seed). It stays cached once
   * settled, including when it rejects, so `use()` throws the error to the
   * nearest ErrorBoundary instead of suspending forever.
   */
  getReady: (() => Promise<void>) | null;
  /** Drops a failed attempt so the next `getReady()` tries again. */
  retry: () => void;
};

const FateStateContext = createContext<FateState | null>(null);

/**
 * Builds the readiness state for a client. Seeding starts right away.
 * `seed` is injectable for tests.
 */
export function createFateState(
  client: AppFateClient,
  seed: Seed = ensureSeeded,
): FateState {
  let ready: Promise<void> | undefined;
  let failed = false;

  const getReady = () => {
    if (!ready) {
      const attempt = seed(client);
      ready = attempt;
      failed = false;
      // Marks the failure and avoids an unhandled rejection on pages without
      // data blocks. `ready` keeps the rejected promise: consumers receive the
      // error through `use()` and only `retry()` starts a new attempt.
      attempt.catch((error: unknown) => {
        if (ready === attempt) {
          failed = true;
        }
        console.error('Failed to load the local data store.', error);
      });
    }
    return ready;
  };

  const retry = () => {
    if (!failed) {
      return;
    }
    ready = undefined;
    failed = false;
    // If IndexedDB failed to restore, `persistence.ready` stays rejected
    // until the session is told to retry.
    if (client.persistence?.getSnapshot().status === 'error') {
      client.persistence.retry();
    }
  };

  void getReady();
  return { client, getReady, retry };
}

let browserState: FateState | undefined;

/**
 * One persisted client per browser tab, created lazily (never at module
 * scope, which also runs during SSR). Shared across re-mounts and React
 * StrictMode double renders so IndexedDB is opened once.
 */
function getBrowserState(): FateState {
  browserState ??= createFateState(createFateClient());
  return browserState;
}

/** Provides an existing fate state (used by `FateProvider` and tests). */
export function FateStateProvider({
  state,
  children,
}: {
  state: FateState;
  children: ReactNode;
}) {
  return (
    <FateStateContext value={state}>
      <FateClient client={state.client}>{children}</FateClient>
    </FateStateContext>
  );
}

/**
 * Provides the fate client to the page content.
 *
 * It never blocks rendering: the sidebar, titles and other RSC content render
 * on the server as usual. During SSR a throwaway in-memory client satisfies
 * the provider; data blocks are wrapped in `FateErrorBoundary` + `ClientOnly`
 * + `Suspense` and call `useFateReady()` to suspend until IndexedDB is
 * restored and seeded.
 */
export default function FateProvider({ children }: { children: ReactNode }) {
  const [state] = useState<FateState>(() =>
    typeof window === 'undefined'
      ? { client: createMemoryFateClient(), getReady: null, retry: () => {} }
      : getBrowserState(),
  );
  return <FateStateProvider state={state}>{children}</FateStateProvider>;
}

/** Suspends until the persisted store is restored and seeded. Client-only. */
export function useFateReady() {
  const getReady = use(FateStateContext)?.getReady;
  if (!getReady) {
    throw new Error(
      'useFateReady() must run in the browser, inside <FateProvider> and <ClientOnly>.',
    );
  }
  use(getReady());
}

/**
 * ErrorBoundary for data blocks: "Try again" also restarts a failed
 * restore/seed of the fate store.
 */
export function FateErrorBoundary({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const state = use(FateStateContext);
  return (
    <ErrorBoundary fallback={fallback} onReset={state?.retry}>
      {children}
    </ErrorBoundary>
  );
}

/** Test helper: provides an already seeded client. */
export function TestFateProvider({
  client,
  children,
}: {
  client: AppFateClient;
  children: ReactNode;
}) {
  const [state] = useState(() => createFateState(client, async () => {}));
  return <FateStateProvider state={state}>{children}</FateStateProvider>;
}
