import currency from 'currency.js';

interface SimpleCardProps {
  title: string;
  value: number;
  isDark?: boolean;
}

const SimpleCard = ({ title, value, isDark = false }: SimpleCardProps) => {
  return (
    <article
      className={`flex flex-col gap-3 rounded-lg p-6 ${isDark ? 'bg-grey-900 text-white' : 'bg-white text-grey-900'}`}
    >
      <h3 className="text-size-4">{title}</h3>
      <p className="text-size-1">
        {currency(value, { fromCents: true }).format()}
      </p>
    </article>
  );
};

export default SimpleCard;
