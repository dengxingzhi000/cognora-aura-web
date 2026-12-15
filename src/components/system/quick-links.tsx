'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const QUICK_LINKS = [
  { href: '/order', label: '订单' },
  { href: '/product', label: '商品' },
  { href: '/inventory', label: '库存' },
  { href: '/system/user', label: '用户' },
]

/**
 * Row of common destinations for standalone 404 pages. It reads the locale
 * from the current pathname so the root 404 (outside the locale provider)
 * still links into the right locale tree.
 */
export function QuickLinks() {
  const pathname = usePathname() ?? ''
  const matched = pathname.match(/^\/([a-z]{2}-[A-Z]{2})(\/|$)/)
  const locale = matched?.[1] ?? 'zh-CN'

  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[var(--color-border)] pt-5 text-sm">
      <span className="text-xs text-[var(--color-text-tertiary)]">常用入口</span>
      {QUICK_LINKS.map((link) => (
        <Link
          key={link.href}
          href={'/' + locale + link.href}
          className="text-[var(--color-text-secondary)] transition-colors hover:text-foreground"
        >
          {link.label}
        </Link>
      ))}
    </div>
  )
}
