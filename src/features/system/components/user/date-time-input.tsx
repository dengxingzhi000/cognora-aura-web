"use client";

import { CalendarClock } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type DateTimeInputProps = Omit<
  React.ComponentProps<typeof Input>,
  "type" | "step"
>;

/**
 * Native `datetime-local` only opens its picker when the small calendar
 * indicator is clicked; clicking the text area does nothing. Call
 * `showPicker()` from the click handler so the whole field is clickable.
 */
export function DateTimeInput({ className, onClick, ...props }: DateTimeInputProps) {
  return (
    <div className="relative">
      <Input
        {...props}
        type="datetime-local"
        step={1}
        className={cn(
          "cursor-pointer pr-8 [&::-webkit-calendar-picker-indicator]:opacity-0",
          className,
        )}
        onClick={(event) => {
          onClick?.(event);
          const input = event.currentTarget;
          if (typeof input.showPicker === "function") {
            try {
              input.showPicker();
            } catch {
              input.focus();
            }
          }
        }}
      />
      <CalendarClock className="text-muted-foreground pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2" />
    </div>
  );
}
