'use client';

import { useFateReady } from '@/components/providers/FateProvider';
import { BalanceView } from '@/lib/fate/views';
import { useRequest, useView } from 'react-fate';
import SimpleCard from '../SimpleCard';

/** Current balance, income and expenses, read from the fate store. */
export default function BalanceSummary() {
  useFateReady();
  const { balance } = useRequest({ balance: { view: BalanceView } });
  const { current, income, expenses } = useView(BalanceView, balance);

  return (
    <section
      aria-label="Balance summary"
      className="grid grid-cols-1 gap-3 md:grid-cols-3"
    >
      <SimpleCard title="Current Balance" value={current} isDark />
      <SimpleCard title="Income" value={income} />
      <SimpleCard title="Expenses" value={expenses} />
    </section>
  );
}
