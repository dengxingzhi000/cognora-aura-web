import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
  /** Hide the wordmark and render the glyph only (collapsed rail, mobile). */
  iconOnly?: boolean;
}

/**
 * Monochrome brand lockup: an inverted square glyph plus the wordmark. It uses
 * the foreground/background pair so it flips with the theme exactly like the
 * primary control.
 */
export function BrandMark({ className, iconOnly = false }: BrandMarkProps) {
  const t = useTranslations("login");

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandGlyph />
      {!iconOnly && (
        <span className="text-[15px] leading-5 font-semibold tracking-[-0.02em] text-foreground">
          {t("brandName")}
        </span>
      )}
    </span>
  );
}

interface BrandGlyphProps {
  className?: string;
}

export function BrandGlyph({ className }: BrandGlyphProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-md bg-foreground text-xs leading-none font-semibold text-background",
        className
      )}
    >
      S
    </span>
  );
}
