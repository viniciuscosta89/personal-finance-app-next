'use client';

import { useFateReady } from '@/components/providers/FateProvider';
import type { FinanceEntity } from '@/lib/fate/views';
import { formatCents } from '@/lib/finance/money';
import { useRequest, useView, view } from 'react-fate';

const PotsTotalView = view<FinanceEntity>()({
  id: true,
  pots: { items: { node: { id: true, total: true } } },
});

/** Sum of every pot's saved amount, read from the fate store. */
export default function TotalSaved() {
  useFateReady();
  const { finance } = useRequest({ finance: { view: PotsTotalView } });
  const { pots } = useView(PotsTotalView, finance);
  const totalSaved = pots.items.reduce(
    (sum, { node }) => sum + (node.total ?? 0),
    0,
  );

  return (
    <span className="text-size-1 text-grey-900">{formatCents(totalSaved)}</span>
  );
}
