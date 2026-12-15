import {
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Select as ShadSelect,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { SelectItemProps } from '@radix-ui/react-select';
import { FormControl, FormItem, FormLabel } from '../ui/form';

type Colors =
  | 'green'
  | 'yellow'
  | 'cyan'
  | 'navy'
  | 'red'
  | 'purple'
  | 'turquoise';

const colors: { color: string; value: Colors; label: string }[] = [
  {
    color: 'bg-green',
    value: 'green',
    label: 'Green',
  },
  {
    color: 'bg-yellow',
    value: 'yellow',
    label: 'Yellow',
  },
  {
    color: 'bg-cyan',
    value: 'cyan',
    label: 'Cyan',
  },
  {
    color: 'bg-navy',
    value: 'navy',
    label: 'Navy',
  },
  {
    color: 'bg-red',
    value: 'red',
    label: 'Red',
  },
  {
    color: 'bg-purple',
    value: 'purple',
    label: 'Purple',
  },
  {
    color: 'bg-turquoise',
    value: 'turquoise',
    label: 'Turquoise',
  },
];

interface ItemProps extends SelectItemProps {
  color?: Colors;
  label: string;
  value: string;
}

interface SelectProps {
  id?: string;
  items: ItemProps[];
  label?: string;
  name?: string;
  placeholder?: string;
  onValueChange?: (value: string) => void;
  isAlreadySelected?: Colors[];
  value: string;
}

const Select = ({
  id,
  label,
  name = id,
  items,
  isAlreadySelected,
  placeholder,
  ...props
}: SelectProps) => {
  return (
    <FormItem>
      <FormLabel htmlFor={id} className="font-bold text-grey-500 text-size-5">
        {label}
      </FormLabel>

      <ShadSelect data-cy={id} name={name} {...props}>
        <FormControl>
          <SelectTrigger className="w-full" data-cy={`${id}-trigger`} id={id}>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
        </FormControl>
        <SelectContent>
          {items.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
              data-cy={`${id}-item-${item.value}`}
              isAlreadyUsed={isAlreadySelected?.includes(item.color as Colors)}
              className={cn(
                'focus:bg-accent focus:text-accent-foreground',
                item.color ? 'pl-8' : '',
              )}
            >
              <div className="flex items-center gap-3">
                {item.color ? (
                  <span
                    className={cn(
                      'h-4 w-4 rounded-full',
                      colors.find((color) => color.value === item.color)?.color,
                    )}
                  />
                ) : null}
                {item.label}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </ShadSelect>
    </FormItem>
  );
};

export default Select;
