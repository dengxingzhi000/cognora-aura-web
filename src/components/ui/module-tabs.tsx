'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLocale } from 'next-intl'

import { cn } from '@/lib/utils'

export interface ModuleTab {
  href: string
  label: string
}

interface ModuleTabsProps {
  tabs: ModuleTab[]
  className?: string
}

/**
 * Vercel-style section tabs: a hairline rail with 13px labels and a 2px
 * underline on the active route. The longest matching tab wins, so a parent
 * route such as /product does not light up on /product/brand.
 */
export function ModuleTabs({ tabs, className }: ModuleTabsProps) {
  const pathname = usePathname()
  const locale = useLocale()

  const active = tabs
    .filter((tab) => {
      const href = '/' + locale + tab.href
      return pathname === href || pathname.startsWith(href + '/')
    })
    .sort((a, b) => b.href.length - a.href.length)[0]

  return (
    <nav
      aria-label="模块导航"
      className={cn(
        'flex items-center gap-5 overflow-x-auto border-b border-[var(--color-border)]',
        className
      )}
    >
      {tabs.map((tab) => {
        const selected = tab.href === active?.href
        return (
          <Link
            key={tab.href}
            href={'/' + locale + tab.href}
            aria-current={selected ? 'page' : undefined}
            className={cn(
              '-mb-px inline-flex h-9 shrink-0 items-center border-b-2 text-sm font-medium whitespace-nowrap transition-colors',
              selected
                ? 'border-foreground text-foreground'
                : 'border-transparent text-[var(--color-text-secondary)] hover:text-foreground'
            )}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
