import ClientOnly from '@/components/ClientOnly';
import ErrorBoundary from '@/components/ErrorBoundary';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import BalanceSummary from './components/BalanceSummary';
import BalanceSummarySkeleton from './components/BalanceSummary/BalanceSummarySkeleton';
import PotsCard from './components/PotsCard';

export const metadata: Metadata = {
  title: 'Overview | Personal Finance App',
  description: 'A Frontend Mentor challenge to build a personal finance app.',
};

export default function Home() {
  return (
    <div className="grid gap-8">
      <h1>Overview</h1>

      <ErrorBoundary fallback={<p>We could not load your balance.</p>}>
        <ClientOnly fallback={<BalanceSummarySkeleton />}>
          <Suspense fallback={<BalanceSummarySkeleton />}>
            <BalanceSummary />
          </Suspense>
        </ClientOnly>
      </ErrorBoundary>

      <section>
        <PotsCard />
      </section>
    </div>
  );
}
