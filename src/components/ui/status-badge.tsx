import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Business status chip. Five semantic tones, no per-module styling — a module
 * maps its own status enum to one of these and hands the label over.
 *
 * The label is never optional: colour alone must not carry a business state,
 * so the text is what makes the chip legible.
 */
export type StatusType = "success" | "warning" | "danger" | "info" | "neutral";

const TONE: Record<StatusType, string> = {
  success:
    "border-[var(--color-success)]/25 bg-[var(--color-success-soft)] text-[var(--color-success-text)]",
  warning:
    "border-[var(--color-warning)]/25 bg-[var(--color-warning-soft)] text-[var(--color-warning-text)]",
  danger:
    "border-[var(--color-error)]/25 bg-[var(--color-error-soft)] text-[var(--color-error-text)]",
  info: "border-[var(--color-info)]/25 bg-[var(--color-info-soft)] text-[var(--color-info-text)]",
  neutral:
    "border-border bg-[var(--color-bg-sunken)] text-[var(--color-text-secondary)]",
};

interface StatusBadgeProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  status: StatusType;
  label: string;
}

function StatusBadge({ status, label, className, ...props }: StatusBadgeProps) {
  return (
    <span
      data-slot="status-badge"
      data-status={status}
      className={cn(
        "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 rounded-sm border px-2 text-xs font-medium whitespace-nowrap",
        TONE[status],
        className,
      )}
      {...props}
    >
      {label}
    </span>
  );
}

export { StatusBadge };
