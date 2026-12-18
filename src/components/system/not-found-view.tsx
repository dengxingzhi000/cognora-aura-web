'use client'

import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'

import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { cn } from '@/lib/utils'
import { QuickLinks } from './quick-links'
import { SpecialPageShell } from './special-page-shell'

interface NotFoundViewProps {
  /** Standalone pages (locale root) get the brand header/footer blocks. */
  withShell?: boolean
}

/** 404 view: 404 block, recovery actions and a row of common destinations. */
export function NotFoundView({ withShell = false }: NotFoundViewProps) {
  const router = useRouter()
  const locale = useLocale()

  const body = (
    <div className={cn('flex w-full flex-col items-center', withShell && 'max-w-md')}>
      <ErrorState
        status="not-found"
        code="404"
        title="页面不存在"
        description="您访问的页面不存在或已被移除。"
        className="min-h-0 py-6"
        actions={
          <>
            <Button variant="outline" onClick={() => router.back()}>
              返回上一页
            </Button>
            <Button onClick={() => router.push('/' + locale + '/dashboard')}>
              返回首页
            </Button>
          </>
        }
      />
      <QuickLinks />
    </div>
  )

  return withShell ? <SpecialPageShell>{body}</SpecialPageShell> : body
}
