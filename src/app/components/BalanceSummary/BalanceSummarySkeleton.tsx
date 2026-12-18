import { Skeleton } from '@/components/ui/skeleton';

const CARDS = ['Current Balance', 'Income', 'Expenses'];

export default function BalanceSummarySkeleton() {
  return (
    <section
      aria-label="Loading balance summary"
      aria-busy="true"
      className="grid grid-cols-1 gap-3 md:grid-cols-3"
    >
      {CARDS.map((title, index) => (
        <div
          key={title}
          className={`flex flex-col gap-3 rounded-lg p-6 ${index === 0 ? 'bg-grey-900' : 'bg-white'}`}
        >
          <Skeleton className="h-5 w-32 bg-grey-300/40" />
          <Skeleton className="h-10 w-40 bg-grey-300/40" />
        </div>
      ))}
    </section>
  );
}
