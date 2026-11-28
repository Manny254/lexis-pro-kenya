import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-ink-700 active:bg-ink-900",
        secondary: "border border-hairline-strong bg-paper text-ink-900 hover:bg-row-hover active:bg-hairline",
        outline: "border border-hairline-strong bg-surface text-ink-900 hover:bg-row-hover active:bg-hairline",
        destructive: "border border-error bg-transparent text-error hover:bg-error/10 active:bg-error/15",
        destructiveSolid: "bg-error text-paper hover:bg-error/90 active:bg-error",
        ghost: "text-ink-700 hover:bg-row-hover hover:text-ink-900 active:bg-hairline",
        link: "text-primary underline-offset-4 hover:underline active:text-ink-700",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-10 rounded-md px-6",
        icon: "h-10 w-10",
        iconSm: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
