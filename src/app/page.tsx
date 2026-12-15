import PotsCard from './components/PotsCard';
import SimpleCard from './components/SimpleCard';

export default function Home() {
  return (
    <div className="grid gap-8">
      <h1>Overview</h1>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <SimpleCard title="Current Balance" value={483600} isDark />
        <SimpleCard title="Income" value={381425} />
        <SimpleCard title="Expenses" value={170050} />
      </section>

      <section>
        <PotsCard />
      </section>
    </div>
  );
}
