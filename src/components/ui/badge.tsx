import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none transition-[color,background-color] overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[var(--color-bg-sunken)] text-[var(--color-text-secondary)]",
        secondary:
          "border-transparent bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)]",
        destructive:
          "border-transparent bg-[var(--color-error-soft)] text-[var(--color-error-text)]",
        outline: "border-[var(--color-border)] text-[var(--color-text-secondary)]",
        success:
          "border-transparent bg-[var(--color-success-soft)] text-[var(--color-success-text)]",
        warning:
          "border-transparent bg-[var(--color-warning-soft)] text-[var(--color-warning-text)]",
        info: "border-transparent bg-[var(--color-info-soft)] text-[var(--color-info-text)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
