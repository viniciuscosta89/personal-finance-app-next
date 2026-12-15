import { slugify } from '@/lib/data/normalize';
import { formatCents } from '@/lib/finance/money';

interface SimpleCardProps {
  title: string;
  /** Integer cents. */
  value: number;
  isDark?: boolean;
}

const SimpleCard = ({ title, value, isDark = false }: SimpleCardProps) => {
  const titleId = `card-${slugify(title)}`;
  return (
    <article
      aria-labelledby={titleId}
      className={`flex flex-col gap-3 rounded-lg p-6 ${isDark ? 'bg-grey-900 text-white' : 'bg-white text-grey-900'}`}
    >
      <h3 id={titleId} className="text-size-4">
        {title}
      </h3>
      <p className="text-size-1">{formatCents(value)}</p>
    </article>
  );
};

export default SimpleCard;
