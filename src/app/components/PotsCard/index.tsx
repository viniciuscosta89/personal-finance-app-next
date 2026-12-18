import ClientOnly from '@/components/ClientOnly';
import Button from '@/components/Button';
import { FateErrorBoundary } from '@/components/providers/FateProvider';
import { Skeleton } from '@/components/ui/skeleton';
import { CaretRightIcon, TipJarIcon } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { Suspense } from 'react';
import TotalSaved from './TotalSaved';

const TotalSavedSkeleton = () => (
  <Skeleton
    aria-label="Loading total saved"
    className="h-10 w-28 bg-grey-300/40"
  />
);

const PotsCard = () => {
  return (
    <div className="flex flex-col gap-5 rounded-lg bg-white px-5 py-6">
      <div className="flex items-center justify-between">
        <h2 className="text-size-2 text-grey-900">Pots</h2>
        <Button asChild variant="tertiary">
          <Link href="/pots">
            <span>See Details</span>
            <CaretRightIcon weight="fill" />
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-4 rounded-lg bg-beige-100 p-4">
          <TipJarIcon width={40} height={40} className="text-green" />
          <div className="flex flex-col items-center gap-2">
            <span className="text-size-4 text-grey-500">Total Saved</span>
            <FateErrorBoundary fallback={<p>Could not load your pots.</p>}>
              <ClientOnly fallback={<TotalSavedSkeleton />}>
                <Suspense fallback={<TotalSavedSkeleton />}>
                  <TotalSaved />
                </Suspense>
              </ClientOnly>
            </FateErrorBoundary>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PotsCard;
