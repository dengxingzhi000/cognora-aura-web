'use client'

import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { Home, RotateCcw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'

interface RouteErrorViewProps {
  error: Error & { digest?: string }
  reset: () => void
}

/** Shared route error boundary for the app group and the locale segment. */
export function RouteErrorView({ error, reset }: RouteErrorViewProps) {
  const router = useRouter()
  const locale = useLocale()

  return (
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
      actions={
        <>
          <Button onClick={reset}>
            <RotateCcw />
            重试
          </Button>
          <Button variant="outline" onClick={() => router.push('/' + locale + '/dashboard')}>
            <Home />
            返回首页
          </Button>
        </>
      }
    />
  )
}
