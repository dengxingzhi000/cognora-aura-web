import type { ReactNode } from "react";
import { FileQuestion, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

interface ErrorStateProps {
  status?: "error" | "not-found";
  /** Large status code shown instead of the icon (404, 500). */
  code?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Full-page failure state. With a code it follows Vercel's minimal 404: a big
 * muted number, one-line title, then the recovery actions.
 */
export function ErrorState({
  status = "error",
  code,
  title,
  description,
  actions,
  className,
}: ErrorStateProps) {
  const Icon = status === "not-found" ? FileQuestion : TriangleAlert;
  return (
    <div
      data-slot="error-state"
      className={cn(
        "flex min-h-[50vh] flex-col items-center justify-center gap-3 px-6 py-16 text-center",
        className
      )}
    >
      {code ? (
        <p className="text-[64px] leading-none font-semibold tracking-[-0.04em] text-[var(--color-text-tertiary)]">
          {code}
        </p>
      ) : (
        <div
          className={cn(
            "flex size-10 items-center justify-center rounded-lg border",
            status === "not-found"
              ? "border-[var(--color-border)] bg-[var(--color-bg-sunken)] text-[var(--color-text-secondary)]"
              : "border-[var(--color-error)]/30 bg-[var(--color-error-soft)] text-[var(--color-error-text)]"
          )}
        >
          <Icon className="size-5" />
        </div>
      )}
      <h2 className="text-lg font-semibold tracking-[-0.01em]">{title}</h2>
      {description && (
        <div className="max-w-md text-sm leading-5 text-[var(--color-text-secondary)]">
          {description}
        </div>
      )}
      {actions && <div className="mt-2 flex items-center gap-2">{actions}</div>}
    </div>
  );
}
