'use client'

import { RouteErrorView } from '@/components/system/route-error-view'
import { SpecialPageShell } from '@/components/system/special-page-shell'

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <SpecialPageShell>
      <RouteErrorView error={error} reset={reset} />
    </SpecialPageShell>
  )
}
