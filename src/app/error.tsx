'use client'

import Link from 'next/link'
import { RotateCcw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { SpecialPageShell } from '@/components/system/special-page-shell'

/**
 * Root error boundary — sits above the locale provider, so it avoids
 * next-intl hooks. The home link uses next/link rather than a plain anchor,
 * which keeps the client-side navigation without pulling in the locale
 * context.
 */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <SpecialPageShell>
      <ErrorState
        title="页面加载出错"
        description={
          <>
            {error.message || '发生了一个意外错误，请稍后重试。'}
            {error.digest && (
              <span className="mt-1 block font-mono text-xs text-[var(--color-text-tertiary)]">
                错误编号 {error.digest}
              </span>
            )}
          </>
        }
        className="min-h-0 py-6"
        actions={
          <>
            <Button onClick={reset}>
              <RotateCcw />
              重试
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">返回首页</Link>
            </Button>
          </>
        }
      />
    </SpecialPageShell>
  )
}
