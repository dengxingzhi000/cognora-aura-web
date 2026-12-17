import type * as React from "react";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Small label above the title, e.g. the module name. */
  eyebrow?: string;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Page title block: a muted 12px context line, a 24px semibold title with
 * Vercel's tight tracking, and a muted description. Actions sit on the right.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-x-6 gap-y-3",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-xs leading-4 text-[var(--color-text-tertiary)]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl leading-8 font-semibold tracking-[-0.02em] text-foreground">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-3xl text-sm leading-5 text-[var(--color-text-secondary)]">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 pt-1">
          {actions}
        </div>
      )}
    </div>
  );
}
