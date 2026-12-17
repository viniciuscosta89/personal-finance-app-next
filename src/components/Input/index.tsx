import { Input as ShadInput } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { ComponentProps, ReactNode } from 'react';
import { FormControl, FormItem, FormLabel, FormMessage } from '../ui/form';

interface InputProps extends Omit<ComponentProps<'input'>, 'prefix' | 'id'> {
  helperText?: string;
  icon?: ReactNode;
  label?: string;
  prefix?: ReactNode;
}

/**
 * Text field for react-hook-form. Render it inside `<FormField render={({ field }) => <Input {...field} />} />`:
 * `FormControl` sits directly on the `<input>`, so the generated id,
 * `aria-invalid` and `aria-describedby` land on it, and the field props
 * (`name`, `value`, `onChange`, `onBlur`, `ref`) are forwarded.
 */
const Input = ({
  label,
  helperText,
  icon,
  prefix,
  className,
  ...inputProps
}: InputProps) => {
  return (
    <FormItem className="flex flex-col gap-2">
      {label ? (
        <FormLabel className="text-size-5 font-bold text-grey-500">
          {label}
        </FormLabel>
      ) : null}

      <div className="relative flex items-center">
        {prefix ? (
          <span className="pointer-events-none absolute left-5 flex w-3.5 text-beige-500">
            {prefix}
          </span>
        ) : null}

        <FormControl>
          <ShadInput
            {...inputProps}
            className={cn(
              'rounded-md border border-beige-500 px-5 py-3 text-grey-900 placeholder:text-sm hover:border-grey-500 active:border-grey-900 dark:text-grey-100',
              prefix && 'pl-11',
              icon && 'pr-11',
              className,
            )}
          />
        </FormControl>

        {icon ? (
          <span className="pointer-events-none absolute right-5 flex w-3.5 text-grey-900 dark:text-grey-100">
            {icon}
          </span>
        ) : null}
      </div>

      {helperText ? (
        <small className="self-end text-size-5 font-normal text-grey-500">
          {helperText}
        </small>
      ) : null}

      <FormMessage className="text-size-5" />
    </FormItem>
  );
};

export default Input;
