'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { Bot, ChevronDown, Menu, Plus } from 'lucide-react'

import { BrandMark } from '@/components/auth/brand-mark'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useUIStore } from '@/stores/ui-store'
import { GlobalSearch } from './global-search'
import { appMenuItems, matchMenuKey, stripLocale, type AppMenuItem } from './menu-config'

function subtreeContains(item: AppMenuItem, key: string): boolean {
  if (item.key === key) return true
  return item.children?.some((child) => subtreeContains(child, key)) ?? false
}

function firstRoute(item: AppMenuItem): string | null {
  if (item.key.startsWith('/')) return item.key
  for (const child of item.children ?? []) {
    const route = firstRoute(child)
    if (route) return route
  }
  return null
}

/**
 * Content top bar (Vercel project header): the module scope selector on the
 * left, Create New and Agent on the right. Search, notifications and the
 * account row live in the full-height sidebar.
 */
export default function AppHeader() {
  const router = useRouter()
  const pathname = usePathname()
  const locale = useLocale()
  const { setMobileSidebarOpen } = useUIStore()

  const activeKey = matchMenuKey(pathname) ?? stripLocale(pathname)
  const current = appMenuItems.find((item) => subtreeContains(item, activeKey))
  const scopeLabel = current?.label ?? (pathname.includes('/settings') ? '设置' : '全部模块')
  const isAgentActive = pathname.includes('/platform-agent')

  const go = (item: AppMenuItem) => {
    const route = firstRoute(item)
    if (route) router.push('/' + locale + route)
  }

  const goPath = (path: string) => router.push('/' + locale + path)

  return (
    <header
      suppressHydrationWarning
      className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg-header)] px-4 lg:px-6"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="打开导航菜单"
          onClick={() => setMobileSidebarOpen(true)}
        >
          <Menu />
        </Button>

        <Link
          href={'/' + locale + '/dashboard'}
          className="shrink-0 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--color-info)]/20 md:hidden"
        >
          <BrandMark iconOnly />
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="hover:bg-[var(--color-bg-sunken)] flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-sm font-medium transition-colors"
            >
              <span className="max-w-40 truncate">{scopeLabel}</span>
              <ChevronDown className="size-3.5 shrink-0 text-[var(--color-text-tertiary)]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-[70vh] w-56 overflow-y-auto">
            {appMenuItems.map((item) => (
              <DropdownMenuItem key={item.key} onSelect={() => go(item)}>
                {item.icon && (
                  <span className="flex size-3.5 items-center [&>svg]:size-3.5">
                    {item.icon}
                  </span>
                )}
                <span className="truncate">{item.label}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="md:hidden">
          <GlobalSearch compact />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-sm">
              <Plus />
              <span className="hidden sm:inline">新建</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem onSelect={() => goPath('/product/create')}>
              新建商品
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => goPath('/supplier/new')}>
              新建供应商
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => goPath('/purchase/request')}>
              采购申请
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Our platform ships its own agent workbench; this pill is the
            permanent top-right shortcut to it, mirroring Vercel's Agent action. */}
        <Button
          variant={isAgentActive ? 'default' : 'outline'}
          size="sm"
          className="h-8 shrink-0 gap-1.5 rounded-full px-2.5 text-sm sm:px-3"
          asChild
        >
          <Link
            href={'/' + locale + '/platform-agent'}
            aria-label="AI Agent"
            aria-current={isAgentActive ? 'page' : undefined}
            title="AI Agent"
          >
            <Bot aria-hidden="true" />
            <span className="hidden sm:inline">Agent</span>
          </Link>
        </Button>
      </div>
    </header>
  )
}
