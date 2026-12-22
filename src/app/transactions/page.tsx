import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Transactions | Personal Finance App',
  description: 'A Frontend Mentor challenge to build a personal finance app.',
};

export default function Transactions() {
  return (
    <div className="grid gap-8">
      <h1>Transactions</h1>
    </div>
  );
}
