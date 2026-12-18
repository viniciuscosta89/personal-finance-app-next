import ClientOnly from '@/components/ClientOnly';
import {
  createFateState,
  FateErrorBoundary,
  FateStateProvider,
} from '@/components/providers/FateProvider';
import { createTestFateClient } from '@/lib/fate/client';
import { ensureSeeded } from '@/lib/fate/seed';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { expect, it, vi } from 'vite-plus/test';
import BalanceSummary from '.';
import BalanceSummarySkeleton from './BalanceSummarySkeleton';

it('shows the error fallback when loading fails and recovers with a fresh client', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});

  // Simulates a failed IndexedDB restore: the first client never becomes ready.
  const failedSeed = vi.fn(() =>
    Promise.reject(new Error('IndexedDB unavailable')),
  );
  const failedState = createFateState(createTestFateClient(), failedSeed);

  const freshClient = createTestFateClient();
  const recreate = vi.fn(() => createFateState(freshClient, ensureSeeded));

  await act(async () => {
    render(
      <FateStateProvider state={failedState} recreate={recreate}>
        <FateErrorBoundary fallback={<p>We could not load your balance.</p>}>
          <ClientOnly fallback={<BalanceSummarySkeleton />}>
            <Suspense fallback={<BalanceSummarySkeleton />}>
              <BalanceSummary />
            </Suspense>
          </ClientOnly>
        </FateErrorBoundary>
      </FateStateProvider>,
    );
  });

  // The rejection reaches the boundary instead of suspending forever.
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('We could not load your balance.');
  expect(failedSeed).toHaveBeenCalledTimes(1);
  expect(recreate).not.toHaveBeenCalled();

  await act(async () => {
    await userEvent.click(
      within(alert).getByRole('button', { name: 'Try again' }),
    );
  });

  const current = await screen.findByRole('article', {
    name: 'Current Balance',
  });
  expect(within(current).getByText('$4,836.00')).toBeInTheDocument();
  expect(recreate).toHaveBeenCalledTimes(1);
  expect(failedSeed).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
