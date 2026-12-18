import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  /** Compact form for inline panels and dialogs. */
  compact?: boolean;
  className?: string;
}

/**
 * Vercel-style empty block: a bordered icon tile, one-line title, a muted
 * explanation and an optional primary action. Used by tables, cards and pages.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-1 px-4 py-6" : "gap-2 px-6 py-12",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-sunken)] text-[var(--color-text-secondary)]",
          compact ? "mb-0.5 size-8 [&_svg]:size-4" : "mb-1 size-10 [&_svg]:size-5",
        )}
      >
        {icon ?? <Inbox />}
      </div>
      <p className="text-sm leading-5 font-medium text-foreground">{title}</p>
      {description && (
        <div className="max-w-sm text-sm leading-5 text-[var(--color-text-secondary)]">
          {description}
        </div>
      )}
      {action && <div className={compact ? "mt-1" : "mt-2"}>{action}</div>}
    </div>
  );
}
