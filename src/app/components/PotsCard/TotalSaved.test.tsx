import { TestFateProvider } from '@/components/providers/FateProvider';
import { createTestFateClient } from '@/lib/fate/client';
import { ensureSeeded } from '@/lib/fate/seed';
import { act, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { expect, it } from 'vite-plus/test';
import TotalSaved from './TotalSaved';

it('sums every pot and follows deposits', async () => {
  const client = createTestFateClient();
  await ensureSeeded(client);

  await act(async () => {
    render(
      <TestFateProvider client={client}>
        <Suspense fallback={<p>Loading…</p>}>
          <TotalSaved />
        </Suspense>
      </TestFateProvider>,
    );
  });

  // 159 + 110 + 110 + 10 + 531 from data.json.
  expect(await screen.findByText('$920.00')).toBeInTheDocument();

  await act(async () => {
    await client.mutations.pot.deposit({
      input: { id: 'pot-savings', amount: 5000 },
    });
  });

  expect(await screen.findByText('$970.00')).toBeInTheDocument();
});
