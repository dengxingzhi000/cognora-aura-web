import Link from "next/link";
import type { ReactNode } from "react";

import { BrandGlyph } from "@/components/auth/brand-mark";

/**
 * Layout blocks shared by standalone special pages (root 404, root/locale
 * error): a slim brand header, a centered body and a quiet footer.
 */
export function SpecialPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="flex h-16 shrink-0 items-center px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--color-info)]/20"
        >
          <BrandGlyph />
          <span className="text-sm font-semibold tracking-[-0.02em]">SCM Platform</span>
        </Link>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-10">
        {children}
      </main>

      <footer className="flex shrink-0 items-center justify-center gap-2 px-6 pb-6 text-xs text-[var(--color-text-tertiary)]">
        <span>SCM Platform</span>
        <span aria-hidden>·</span>
        <span>供应链管理中台</span>
      </footer>
    </div>
  );
}
