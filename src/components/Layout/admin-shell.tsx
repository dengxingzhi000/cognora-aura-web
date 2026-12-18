'use client'

import AppHeader from './header'
import AppSidebar from './sidebar'

interface AdminShellProps {
  children: React.ReactNode
}

/**
 * Vercel dashboard frame: the sidebar owns the full window height (workspace
 * switcher top-left, account row bottom-left) and the content column owns its
 * own top bar and scroll container.
 */
export default function AdminShell({ children }: AdminShellProps) {
  return (
    <div
      suppressHydrationWarning
      className="flex h-screen overflow-hidden bg-[var(--color-bg-layout)]"
    >
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppHeader />
        <main
          suppressHydrationWarning
          className="min-h-0 flex-1 overflow-y-auto bg-[var(--color-bg-layout)]"
        >
          <div
            className="mx-auto w-full"
            style={{
              maxWidth: 'var(--content-max-width)',
              padding: 'var(--content-padding)',
            }}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
