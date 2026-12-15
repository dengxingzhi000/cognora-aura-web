import type { CSSProperties, ReactNode } from "react";
import { useTranslations } from "next-intl";

import { BrandMark } from "./brand-mark";

interface AuthShellProps {
  children: ReactNode;
}

/**
 * Centered auth shell in Vercel's login language: the brand sits top-left, the
 * form is a 320px column on a monochrome canvas, and the legal note anchors the
 * bottom. The shadcn variables are pinned to the --auth-* palette so the login
 * follows the active theme without inheriting app-specific accents.
 */
export function AuthShell({ children }: AuthShellProps) {
  const t = useTranslations("login");

  return (
    <main
      className="flex min-h-dvh flex-col bg-[var(--auth-bg)] text-[var(--auth-ink)]"
      style={
        {
          "--background": "var(--auth-bg)",
          "--foreground": "var(--auth-ink)",
          "--primary": "var(--auth-btn)",
          "--primary-foreground": "var(--auth-btn-fg)",
          "--ring": "var(--auth-focus)",
          "--input": "var(--auth-line-strong)",
          "--border": "var(--auth-line)",
          "--muted-foreground": "var(--auth-ink-muted)",
          "--accent": "var(--auth-bg-soft)",
          "--accent-foreground": "var(--auth-ink)",
        } as CSSProperties
      }
    >
      <header className="flex h-16 shrink-0 items-center px-6">
        <BrandMark />
      </header>

      <div className="flex flex-1 justify-center px-4 pt-[8vh] pb-16 sm:pt-[12vh]">
        <div className="w-full max-w-[320px]">{children}</div>
      </div>

      <p className="px-6 pb-8 text-center text-xs leading-relaxed text-[var(--auth-ink-muted)]">
        {t("legal")}
      </p>
    </main>
  );
}
