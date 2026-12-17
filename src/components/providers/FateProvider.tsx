'use client';

import ErrorBoundary from '@/components/ErrorBoundary';
import {
  type AppFateClient,
  createFateClient,
  createMemoryFateClient,
} from '@/lib/fate/client';
import { ensureSeeded } from '@/lib/fate/seed';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useMemo,
  useState,
} from 'react';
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
  /** Whether the last restore/seed attempt rejected. */
  hasFailed: () => boolean;
};

type FateContextValue = FateState & {
  /** Starts a fresh attempt after a failure (no-op otherwise). */
  retry: () => void;
};

const FateStateContext = createContext<FateContextValue | null>(null);

/**
 * Builds the readiness state for a client. Seeding starts right away.
 * `seed` is injectable for tests.
 */
export function createFateState(
  client: AppFateClient,
  seed: Seed = ensureSeeded,
): FateState {
  let failed = false;
  const ready = seed(client);
  // Marks the failure and avoids an unhandled rejection on pages without
  // data blocks. Consumers receive the error through `use()`.
  ready.catch((error: unknown) => {
    failed = true;
    console.error('Failed to load the local data store.', error);
  });
  return { client, getReady: () => ready, hasFailed: () => failed };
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

/**
 * Replaces a failed browser state with a brand-new client. A failed IndexedDB
 * restore can't be retried on the same client: its `persistence.ready` stays
 * rejected and `persistence.retry()` only re-sends pending mutations.
 */
function recreateBrowserState(): FateState {
  browserState?.client.persistence?.dispose();
  browserState = createFateState(createFateClient());
  return browserState;
}

const serverState: FateState = {
  client: createMemoryFateClient(),
  getReady: null,
  hasFailed: () => false,
};

/**
 * Provides a fate state. `recreate` builds a replacement state when the user
 * retries after a failure; without it the failed state is kept.
 */
export function FateStateProvider({
  state: initialState,
  recreate,
  children,
}: {
  state: FateState;
  recreate?: () => FateState;
  children: ReactNode;
}) {
  const [state, setState] = useState(initialState);

  const retry = useCallback(() => {
    if (state.hasFailed() && recreate) {
      setState(recreate());
    }
  }, [state, recreate]);

  const value = useMemo(() => ({ ...state, retry }), [state, retry]);

  return (
    <FateStateContext value={value}>
      <FateClient client={state.client}>{children}</FateClient>
    </FateStateContext>
  );
}

/**
 * Provides the fate client to the page content.
 *
 * It never blocks rendering: the sidebar, titles and other RSC content render
 * on the server as usual. During SSR an in-memory client satisfies the
 * provider; data blocks are wrapped in `FateErrorBoundary` + `ClientOnly` +
 * `Suspense` and call `useFateReady()` to suspend until IndexedDB is restored
 * and seeded.
 */
export default function FateProvider({ children }: { children: ReactNode }) {
  const [state] = useState<FateState>(() =>
    typeof window === 'undefined' ? serverState : getBrowserState(),
  );
  return (
    <FateStateProvider state={state} recreate={recreateBrowserState}>
      {children}
    </FateStateProvider>
  );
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
 * restore/seed of the fate store with a fresh client.
 */
export function FateErrorBoundary({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const retry = use(FateStateContext)?.retry;
  return (
    <ErrorBoundary fallback={fallback} onReset={retry}>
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
