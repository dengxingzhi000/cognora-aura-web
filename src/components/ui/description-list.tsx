import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface DescriptionItem {
  label: string;
  value: ReactNode;
  /** A long value (address, message) spans the whole grid row. */
  span?: 2;
}

interface DescriptionListProps {
  items: DescriptionItem[];
  columns?: 2 | 3;
  className?: string;
}

/**
 * Label/value grid that replaces the component library's Descriptions block.
 * Values keep the semantic definition list, so screen readers announce each
 * label with its value instead of a flat pile of divs.
 */
export function DescriptionList({ items, columns = 2, className }: DescriptionListProps) {
  return (
    <dl
      data-slot="description-list"
      className={cn(
        "grid gap-x-8 gap-y-3 text-sm",
        columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3",
        className
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className={cn("flex min-w-0 gap-3", item.span === 2 && "sm:col-span-2")}
        >
          <dt className="text-muted-foreground w-20 shrink-0">{item.label}</dt>
          <dd className="min-w-0 flex-1 break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
