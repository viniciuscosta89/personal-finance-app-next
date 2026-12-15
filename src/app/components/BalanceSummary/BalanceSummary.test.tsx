import { TestFateProvider } from '@/components/providers/FateProvider';
import { createTestFateClient } from '@/lib/fate/client';
import { ensureSeeded } from '@/lib/fate/seed';
import { act, render, screen, within } from '@testing-library/react';
import { Suspense } from 'react';
import { expect, it } from 'vite-plus/test';
import BalanceSummary from '.';

it('shows the balance from the fate store', async () => {
  const client = createTestFateClient();
  await ensureSeeded(client);

  // The component suspends while fate resolves the request.
  await act(async () => {
    render(
      <TestFateProvider client={client}>
        <Suspense fallback={<p>Loading…</p>}>
          <BalanceSummary />
        </Suspense>
      </TestFateProvider>,
    );
  });

  const current = await screen.findByRole('article', {
    name: 'Current Balance',
  });
  expect(within(current).getByText('$4,836.00')).toBeInTheDocument();
  expect(
    within(screen.getByRole('article', { name: 'Income' })).getByText(
      '$3,814.25',
    ),
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole('article', { name: 'Expenses' })).getByText(
      '$1,700.50',
    ),
  ).toBeInTheDocument();
});
