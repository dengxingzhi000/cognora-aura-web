import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface TimelineEntry {
  id?: string;
  text: ReactNode;
  tone?: "default" | "success" | "error" | "warning";
}

interface ActivityTimelineProps {
  items: TimelineEntry[];
  emptyText?: string;
  className?: string;
}

const DOT: Record<NonNullable<TimelineEntry["tone"]>, string> = {
  default: "border-[var(--color-border-strong)] bg-card",
  success: "border-[var(--color-success)] bg-[var(--color-success)]",
  error: "border-[var(--color-error)] bg-[var(--color-error)]",
  warning: "border-[var(--color-warning)] bg-[var(--color-warning)]",
};

/** Vertical activity log: a hairline rail with one dot per event. */
export function ActivityTimeline({
  items,
  emptyText = "暂无记录",
  className,
}: ActivityTimelineProps) {
  if (items.length === 0) {
    return <p className="text-muted-foreground text-sm">{emptyText}</p>;
  }

  return (
    <ol
      data-slot="activity-timeline"
      className={cn("relative space-y-3 border-l border-[var(--color-border)] pl-5", className)}
    >
      {items.map((item, index) => (
        <li key={item.id ?? index} className="relative text-sm">
          <span
            aria-hidden
            className={cn(
              "absolute top-1.5 -left-[26px] size-2.5 rounded-full border-2",
              DOT[item.tone ?? "default"]
            )}
          />
          <span className="text-[var(--color-text)]">{item.text}</span>
        </li>
      ))}
    </ol>
  );
}
