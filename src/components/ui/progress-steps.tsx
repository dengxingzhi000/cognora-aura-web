import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export interface ProgressStep {
  title: string;
  description?: string;
  /** Terminal states (cancelled, refunded) paint the step in the error tone. */
  tone?: "default" | "error" | "warning";
}

interface ProgressStepsProps {
  steps: ProgressStep[];
  current: number;
  className?: string;
}

/**
 * Horizontal progress for a known sequence (order lifecycle, approval flow).
 * Completed steps carry a check, the current one is brand-filled and the rest
 * stay muted; a terminal step can be painted in the error or warning tone.
 */
export function ProgressSteps({ steps, current, className }: ProgressStepsProps) {
  return (
    <ol data-slot="progress-steps" className={cn("flex w-full items-start", className)}>
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        const tone = step.tone ?? "default";
        const toneReached = (done || active) && tone !== "default";

        return (
          <li key={step.title} className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-center">
              <span
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums",
                  done &&
                    tone === "default" &&
                    "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-on)]",
                  active &&
                    tone === "default" &&
                    "border-[var(--color-primary)] bg-[var(--color-primary-bg)] text-[var(--color-primary-text)]",
                  !done &&
                    !active &&
                    "border-[var(--color-border)] bg-[var(--color-bg-sunken)] text-[var(--color-text-tertiary)]",
                  toneReached &&
                    tone === "error" &&
                    "border-[var(--color-error)] bg-[var(--color-error-soft)] text-[var(--color-error-text)]",
                  toneReached &&
                    tone === "warning" &&
                    "border-[var(--color-warning)] bg-[var(--color-warning-soft)] text-[var(--color-warning-text)]",
                  !toneReached &&
                    tone !== "default" &&
                    "border-[var(--color-border)] bg-[var(--color-bg-sunken)] text-[var(--color-text-tertiary)]"
                )}
              >
                {done && tone === "default" ? <Check className="size-3.5" /> : index + 1}
              </span>
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className={cn(
                    "mx-1 h-px flex-1",
                    done ? "bg-[var(--color-primary)]/40" : "bg-[var(--color-border)]"
                  )}
                />
              )}
            </div>
            <div className="pr-2">
              <p
                className={cn(
                  "truncate text-xs font-medium",
                  toneReached && tone === "error" && "text-[var(--color-error-text)]",
                  toneReached && tone === "warning" && "text-[var(--color-warning-text)]",
                  !toneReached &&
                    (active || done ? "text-foreground" : "text-[var(--color-text-tertiary)]")
                )}
              >
                {step.title}
              </p>
              {step.description && (
                <p className="text-muted-foreground truncate text-xs">
                  {step.description}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
