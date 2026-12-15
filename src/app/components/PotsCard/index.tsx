import Button from '@/components/Button';
import { CaretRightIcon } from '@phosphor-icons/react/dist/ssr';
import { TipJarIcon } from '@phosphor-icons/react/ssr';
import Link from 'next/link';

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
            <span className="text-size-1 text-grey-900">$850</span>
          </div>
        </div>

        <div className="grid grid-cols-2 grid-rows-2 gap-4">{/* */}</div>
      </div>
    </div>
  );
};

export default PotsCard;
