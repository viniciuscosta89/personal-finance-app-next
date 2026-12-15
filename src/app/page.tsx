import ClientOnly from '@/components/ClientOnly';
import { FateErrorBoundary } from '@/components/providers/FateProvider';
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

      <FateErrorBoundary fallback={<p>We could not load your balance.</p>}>
        <ClientOnly fallback={<BalanceSummarySkeleton />}>
          <Suspense fallback={<BalanceSummarySkeleton />}>
            <BalanceSummary />
          </Suspense>
        </ClientOnly>
      </FateErrorBoundary>

      <section>
        <PotsCard />
      </section>
    </div>
  );
}
