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

it('shows the error fallback when seeding fails and recovers on retry', async () => {
  const client = createTestFateClient();
  const seed = vi
    .fn<(c: typeof client) => Promise<void>>()
    .mockRejectedValueOnce(new Error('IndexedDB unavailable'))
    .mockImplementation((c) => ensureSeeded(c));
  vi.spyOn(console, 'error').mockImplementation(() => {});

  const state = createFateState(client, seed);

  await act(async () => {
    render(
      <FateStateProvider state={state}>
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
  expect(seed).toHaveBeenCalledTimes(1);

  await act(async () => {
    await userEvent.click(
      within(alert).getByRole('button', { name: 'Try again' }),
    );
  });

  const current = await screen.findByRole('article', {
    name: 'Current Balance',
  });
  expect(within(current).getByText('$4,836.00')).toBeInTheDocument();
  expect(seed).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
