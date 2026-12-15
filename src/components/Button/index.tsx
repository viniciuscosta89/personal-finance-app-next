import { type VariantProps, cva } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";
import { Button as ShadButton } from "../ui/button";

interface ButtonProps extends ComponentProps<"button"> {
  children: ReactNode;
  asChild?: boolean;
}

const buttonVariants = cva(" duration-300 ease-in-out", {
  variants: {
    variant: {
      primary:
        "bg-grey-900 dark:bg-grey-100 text-white dark:text-black hover:bg-grey-500 dark:hover:bg-grey-300",
      secondary:
        "bg-beige-100 dark:bg-beige-500 border border-beige-100 dark:border-beige-500 text-grey-900 dark:text-grey-100 hover:border-beige-500 dark:hover:border-beige-100 hover:bg-white dark:hover:bg-black",
      tertiary:
        "bg-transparent hover:bg-transparent shadow-none text-grey-500 dark:text-grey-300 hover:text-grey-900 dark:hover:text-grey-100",
      destroy:
        "bg-red text-white hover:bg-red/80 dark:hover:bg-red/20 dark:text-black",
    },
    size: {
      default: "rounded-md p-4",
      inline: "p-0",
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "default",
  },
});

const Button = ({
  children,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps & VariantProps<typeof buttonVariants>) => {
  return (
    <ShadButton
      className={buttonVariants({ variant, size })}
      asChild={asChild}
      type={props.type || "button"}
      {...props}
    >
      {children}
    </ShadButton>
  );
};

export default Button;
