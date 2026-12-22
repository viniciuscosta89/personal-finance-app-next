'use client';

import { type ReactNode, useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/** `true` after hydration on the client, `false` on the server and while hydrating. */
export function useIsClient() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Renders `fallback` on the server and during hydration, and `children` only
 * once mounted in the browser (e.g. for anything that reads IndexedDB).
 */
export default function ClientOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return useIsClient() ? children : fallback;
}
