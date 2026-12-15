'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLocale } from 'next-intl'
import { Bell, ShieldCheck, SlidersHorizontal, UserRound } from 'lucide-react'

import { cn } from '@/lib/utils'

const ITEMS = [
  { href: '/settings/profile', label: '个人资料', icon: UserRound },
  { href: '/settings/security', label: '账号安全', icon: ShieldCheck },
  { href: '/settings/notifications', label: '通知偏好', icon: Bell },
  { href: '/settings/preferences', label: '系统设置', icon: SlidersHorizontal },
]

/**
 * Settings section nav, mirroring Vercel's settings rail: one compact row per
 * section, active row filled. Horizontal and scrollable on mobile.
 */
export function SettingsNav() {
  const pathname = usePathname()
  const locale = useLocale()

  return (
    <nav
      aria-label="设置导航"
      className="flex gap-1 overflow-x-auto border-b border-[var(--color-border)] pb-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:border-b-0 lg:pb-0"
    >
      {ITEMS.map((item) => {
        const href = '/' + locale + item.href
        const active = pathname === href || pathname.startsWith(href + '/')
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-8 shrink-0 items-center gap-2 rounded-md px-2.5 text-sm transition-colors',
              active
                ? 'bg-[var(--color-bg-sunken)] font-medium text-foreground'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-sunken)] hover:text-foreground'
            )}
          >
            <Icon className="size-4" />
            <span className="whitespace-nowrap">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
