import type { ReactNode } from "react";

interface LoginCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/** Vercel-style auth heading: 32px semibold, tight tracking, muted subtitle. */
export function LoginCard({ title, subtitle, children }: LoginCardProps) {
  return (
    <div>
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-[32px] leading-10 font-semibold tracking-[-0.03em] text-[var(--auth-ink)]">
          {title}
        </h1>
        <p className="text-balance text-sm leading-5 text-[var(--auth-ink-soft)]">
          {subtitle}
        </p>
      </div>

      <div className="mt-8">{children}</div>
    </div>
  );
}
