"use client";

import * as React from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

interface TagsInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}

/**
 * Free-text token input: Enter or a comma commits the current token, Backspace
 * on an empty field removes the last one. Used for multi-value query filters.
 */
export function TagsInput({
  value,
  onChange,
  placeholder = "输入后回车",
  disabled,
  className,
  "aria-label": ariaLabel,
}: TagsInputProps) {
  const [draft, setDraft] = React.useState("");

  const commit = () => {
    const token = draft.trim();
    if (!token) return;
    if (!value.includes(token)) onChange([...value, token]);
    setDraft("");
  };

  return (
    <div
      className={cn(
        "border-input focus-within:border-ring focus-within:ring-ring/40 flex min-h-9 w-full flex-wrap items-center gap-1 rounded-sm border px-2 py-1 text-sm transition-[color,box-shadow,border-color] focus-within:ring-[3px]",
        disabled && "cursor-not-allowed opacity-50",
        className
      )}
    >
      {value.map((tag) => (
        <span
          key={tag}
          className="bg-secondary text-secondary-foreground inline-flex h-6 items-center gap-1 rounded-sm px-1.5 text-xs"
        >
          {tag}
          {!disabled && (
            <button
              type="button"
              aria-label={"移除 " + tag}
              onClick={() => onChange(value.filter((item) => item !== tag))}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          )}
        </span>
      ))}
      <input
        aria-label={ariaLabel}
        value={draft}
        disabled={disabled}
        placeholder={value.length === 0 ? placeholder : undefined}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            commit();
          }
          if (event.key === "Backspace" && draft === "" && value.length > 0) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={commit}
        className="placeholder:text-muted-foreground h-6 min-w-24 flex-1 bg-transparent outline-none"
      />
    </div>
  );
}
