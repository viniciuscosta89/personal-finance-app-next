import { Input as ShadInput } from '@/components/ui/input';
import type { ReactNode } from 'react';
import { FormControl, FormItem, FormLabel } from '../ui/form';

interface InputProps {
  helperText?: string;
  icon?: ReactNode;
  id: string;
  label?: string;
  name?: string;
  placeholder?: string;
  prefix?: ReactNode;
}

const Input = ({
  id,
  label,
  placeholder,
  helperText,
  icon,
  prefix,
}: InputProps) => {
  return (
    <FormItem className="flex flex-col gap-2">
      {label ? (
        <FormLabel htmlFor={id} className="text-size-5 font-bold text-grey-500">
          {label}
        </FormLabel>
      ) : null}

      <FormControl>
        <div className="relative flex items-center">
          {prefix ? (
            <span className="absolute left-5 flex w-3.5 text-beige-500">
              {prefix}
            </span>
          ) : null}

          <ShadInput
            placeholder={placeholder}
            id={id}
            className={`rounded-md border border-beige-500 px-5 py-3 text-grey-900 placeholder:text-sm hover:border-grey-500 active:border-grey-900 dark:text-grey-100 ${prefix ? 'pl-11' : ''} ${icon ? 'pr-11' : ''} `}
          />

          {icon ? (
            <span className="absolute right-5 flex w-3.5 text-grey-900 dark:text-grey-100">
              {icon}
            </span>
          ) : null}
        </div>
      </FormControl>

      {helperText ? (
        <small className="self-end text-size-5 font-normal text-grey-500">
          {helperText}
        </small>
      ) : null}
    </FormItem>
  );
};

export default Input;
