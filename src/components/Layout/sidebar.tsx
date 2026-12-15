'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useLocale } from 'next-intl'
import {
  Check,
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  Moon,
  MoreHorizontal,
  Settings,
  Sun,
  UserRound,
  X,
} from 'lucide-react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/stores/ui-store'
import { useAuthStore } from '@/stores/useAuthStore'
import { useTenantStore } from '@/stores/tenant-store'
import { usePermission } from '@/hooks/use-permission'
import { tokens } from '@/lib/design-tokens'
import NotificationBell from '@/features/notification/components/notification-bell'
import { GlobalSearch } from './global-search'
import {
  appMenuItems,
  filterMenuItems,
  matchMenuKey,
  stripLocale,
  type AppMenuItem,
} from './menu-config'

const DIVIDER_BEFORE = new Set(['group-tenant', 'group-ecommerce'])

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

function WorkspaceSwitcher({ collapsed }: { collapsed: boolean }) {
  const router = useRouter()
  const locale = useLocale()
  const { currentTenant, tenantList, setTenant } = useTenantStore()
  const name = currentTenant?.name || 'SCM Platform'
  const initial = name.slice(0, 1).toUpperCase()
  const plan = currentTenant?.code ? currentTenant.code.toUpperCase().slice(0, 8) : 'SCM'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            'hover:bg-[var(--color-bg-sunken)] flex w-full items-center gap-2 rounded-md p-1.5 text-left transition-colors',
            collapsed && 'justify-center p-0'
          )}
          aria-label="切换工作区"
        >
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#ff4ecd,#7c3aed,#0ea5e9)] p-[1.5px]">
            <span className="grid size-full place-items-center rounded-full bg-[var(--color-bg-sider)] text-xs font-semibold text-foreground">
              {initial}
            </span>
          </span>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                {name}
              </span>
              <Badge variant="outline" className="h-5 shrink-0 px-1.5 text-xs font-normal">
                {plan}
              </Badge>
              <ChevronsUpDown className="size-3.5 shrink-0 text-[var(--color-text-tertiary)]" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs font-normal text-[var(--color-text-tertiary)]">
          工作区
        </DropdownMenuLabel>
        {tenantList.length === 0 ? (
          <DropdownMenuItem disabled>{name}</DropdownMenuItem>
        ) : (
          tenantList.map((tenant) => (
            <DropdownMenuItem
              key={tenant.id}
              onSelect={() => setTenant(tenant)}
            >
              <Check
                className={cn(
                  'size-3.5',
                  tenant.id === currentTenant?.id ? 'opacity-100' : 'opacity-0'
                )}
              />
              <span className="truncate">{tenant.name}</span>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push('/' + locale + '/tenant')}>
          工作区设置
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface FlyoutListProps {
  items: AppMenuItem[]
  activeKey: string
  depth?: number
  onNavigate: (key: string) => void
}

function FlyoutList({ items, activeKey, depth = 0, onNavigate }: FlyoutListProps) {
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => {
        if (item.children?.length) {
          return (
            <li key={item.key} className="pt-1">
              <p
                className={cn(
                  'px-2 pb-1 text-xs font-medium text-[var(--color-text-tertiary)]',
                  depth > 0 && 'pl-4'
                )}
              >
                {item.label}
              </p>
              {item.key.startsWith('/') && (
                <button
                  type="button"
                  onClick={() => onNavigate(item.key)}
                  className="hover:bg-[var(--color-bg-sunken)] flex h-8 w-full items-center rounded-md px-2 text-sm text-[var(--color-text-secondary)] hover:text-foreground"
                >
                  概览
                </button>
              )}
              <FlyoutList
                items={item.children}
                activeKey={activeKey}
                depth={depth + 1}
                onNavigate={onNavigate}
              />
            </li>
          )
        }

        const selected = item.key === activeKey
        return (
          <li key={item.key}>
            <button
              type="button"
              onClick={() => onNavigate(item.key)}
              aria-current={selected ? 'page' : undefined}
              className={cn(
                'flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm transition-colors',
                depth > 0 && 'pl-4',
                selected
                  ? 'bg-[var(--color-bg-sunken)] font-medium text-foreground'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-sunken)] hover:text-foreground'
              )}
            >
              {item.icon && (
                <span className="flex shrink-0 items-center [&>svg]:size-3.5">{item.icon}</span>
              )}
              <span className="truncate">{item.label}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

interface TopNavProps {
  items: AppMenuItem[]
  activeKey: string
  collapsed: boolean
  openKey: string | null
  onOpenKeyChange: (key: string | null) => void
  onNavigate: (key: string) => void
  /** Mobile drawer expands children inline; desktop opens a flyout panel. */
  inline?: boolean
}

function TopNav({
  items,
  activeKey,
  collapsed,
  openKey,
  onOpenKeyChange,
  onNavigate,
  inline = false,
}: TopNavProps) {
  // The mobile drawer keeps its own expansion state: the desktop flyout owns
  // openKey, and sharing it let a closing Popover cancel the inline toggle.
  const [inlineOpen, setInlineOpen] = useState<string | null>(null)

  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => {
        const hasChildren = Boolean(item.children?.length)
        const activeInside = subtreeContains(item, activeKey)
        const selected = item.key === activeKey
        const row = (
          <button
            type="button"
            aria-haspopup={hasChildren ? 'menu' : undefined}
            aria-expanded={hasChildren ? openKey === item.key : undefined}
            aria-current={selected ? 'page' : undefined}
            title={collapsed ? item.label : undefined}
            onClick={() => {
              if (!hasChildren) onNavigate(item.key)
            }}
            className={cn(
              'flex h-8 w-full items-center gap-2.5 rounded-md text-sm transition-colors',
              collapsed ? 'justify-center px-0' : 'px-2.5',
              activeInside
                ? 'bg-[var(--color-bg-sunken)] font-medium text-foreground'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-sunken)] hover:text-foreground'
            )}
          >
            {item.icon && (
              <span className="flex shrink-0 items-center [&>svg]:size-4">{item.icon}</span>
            )}
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                {hasChildren && (
                  <ChevronRight className="size-3.5 shrink-0 text-[var(--color-text-tertiary)]" />
                )}
              </>
            )}
          </button>
        )

        if (hasChildren && inline) {
          const expanded = inlineOpen === item.key
          return (
            <li key={item.key}>
              {DIVIDER_BEFORE.has(item.key) && (
                <div className="my-2 h-px bg-[var(--color-border)]" />
              )}
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setInlineOpen(expanded ? null : item.key)}
                className={cn(
                  'flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors',
                  activeInside
                    ? 'bg-[var(--color-bg-sunken)] font-medium text-foreground'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-sunken)] hover:text-foreground'
                )}
              >
                {item.icon && (
                  <span className="flex shrink-0 items-center [&>svg]:size-4">{item.icon}</span>
                )}
                <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                <ChevronRight
                  className={cn(
                    'size-3.5 shrink-0 text-[var(--color-text-tertiary)] transition-transform',
                    expanded && 'rotate-90'
                  )}
                />
              </button>
              {expanded && (
                <div className="mt-0.5 ml-4 border-l border-[var(--color-border)] pl-1.5">
                  {item.key.startsWith('/') && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenKeyChange(null)
                        onNavigate(item.key)
                      }}
                      className="hover:bg-[var(--color-bg-sunken)] flex h-8 w-full items-center rounded-md px-2 text-sm text-[var(--color-text-secondary)] hover:text-foreground"
                    >
                      概览
                    </button>
                  )}
                  <FlyoutList
                    items={item.children!}
                    activeKey={activeKey}
                    onNavigate={(key) => {
                      setInlineOpen(null)
                      onNavigate(key)
                    }}
                  />
                </div>
              )}
            </li>
          )
        }

        return (
          <li key={item.key}>
            {DIVIDER_BEFORE.has(item.key) && (
              <div className="my-2 h-px bg-[var(--color-border)]" />
            )}
            {hasChildren ? (
              <Popover
                open={openKey === item.key}
                onOpenChange={(open) => onOpenKeyChange(open ? item.key : null)}
              >
                <PopoverTrigger asChild>{row}</PopoverTrigger>
                <PopoverContent
                  side="right"
                  align="start"
                  sideOffset={8}
                  className="w-60 overflow-hidden p-1"
                >
                  <p className="px-2 py-1.5 text-xs font-medium text-[var(--color-text-tertiary)]">
                    {item.label}
                  </p>
                  <div className="max-h-[70vh] overflow-y-auto">
                    {item.key.startsWith('/') && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenKeyChange(null)
                          onNavigate(item.key)
                        }}
                        className="hover:bg-[var(--color-bg-sunken)] flex h-8 w-full items-center rounded-md px-2 text-sm text-[var(--color-text-secondary)] hover:text-foreground"
                      >
                        概览
                      </button>
                    )}
                    <FlyoutList
                      items={item.children!}
                      activeKey={activeKey}
                      onNavigate={(key) => {
                        onOpenKeyChange(null)
                        onNavigate(key)
                      }}
                    />
                  </div>
                </PopoverContent>
              </Popover>
            ) : (
              row
            )}
          </li>
        )
      })}
    </ul>
  )
}

function AccountRow({ collapsed }: { collapsed: boolean }) {
  const router = useRouter()
  const locale = useLocale()
  const { user, logout } = useAuthStore()
  const { themeMode, setThemeMode } = useUIStore()
  const label = user?.email || user?.displayName || user?.username || '未登录'
  const initial = label.slice(0, 1).toUpperCase()

  const handleLogout = () => {
    logout()
    router.push('/' + locale + '/login')
  }

  return (
    <div className="border-t border-[var(--color-border)] p-2">
      <div
        className={cn(
          'flex items-center gap-2 rounded-md',
          collapsed ? 'flex-col py-1' : 'p-1.5 hover:bg-[var(--color-bg-sunken)]'
        )}
      >
        <Avatar className="size-6">
          <AvatarFallback className="text-xs">{initial}</AvatarFallback>
        </Avatar>
        {!collapsed && (
          <span className="min-w-0 flex-1 truncate text-xs text-[var(--color-text-secondary)]">
            {label}
          </span>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-7 shrink-0"
              aria-label="账户菜单"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" className="w-48">
            <DropdownMenuLabel className="truncate text-xs font-normal text-[var(--color-text-tertiary)]">
              {user?.email || label}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => router.push('/' + locale + '/settings/profile')}>
              <UserRound />
              个人中心
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push('/' + locale + '/settings/preferences')}>
              <Settings />
              系统设置
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
            >
              {themeMode === 'dark' ? <Sun /> : <Moon />}
              {themeMode === 'dark' ? '浅色模式' : '深色模式'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={handleLogout}>
              <LogOut />
              退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {!collapsed && <NotificationBell />}
      </div>
    </div>
  )
}

export default function AppSidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const locale = useLocale()
  const { hasPermission, permissions } = usePermission()
  const { sidebarCollapsed, mobileSidebarOpen, setMobileSidebarOpen } = useUIStore()
  const [openKey, setOpenKey] = useState<string | null>(null)

  useEffect(() => {
    setMobileSidebarOpen(false)
    setOpenKey(null)
  }, [pathname, setMobileSidebarOpen])

  const visibleItems =
    permissions.length > 0
      ? filterMenuItems(appMenuItems, hasPermission)
      : appMenuItems

  const activeKey = matchMenuKey(pathname) ?? stripLocale(pathname)

  const handleNavigate = (key: string) => {
    setMobileSidebarOpen(false)
    setOpenKey(null)
    router.push('/' + locale + key)
  }

  const nav = (collapsed: boolean, inline = false) => (
    <TopNav
      items={visibleItems}
      activeKey={activeKey}
      collapsed={collapsed}
      openKey={openKey}
      onOpenKeyChange={setOpenKey}
      onNavigate={handleNavigate}
      inline={inline}
    />
  )

  return (
    <>
      <aside
        suppressHydrationWarning
        className="sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-r border-[var(--color-border)] bg-[var(--color-bg-sider)] lg:flex"
        style={{
          width: sidebarCollapsed
            ? tokens.layout.sidebarCollapsedWidth
            : tokens.layout.sidebarWidth,
        }}
      >
        <div className={cn('shrink-0', sidebarCollapsed ? 'px-2 py-3' : 'px-3 pt-3 pb-2')}>
          <WorkspaceSwitcher collapsed={sidebarCollapsed} />
          <div className="mt-2">
            {sidebarCollapsed ? (
              <div className="flex justify-center">
                <GlobalSearch compact sidebar />
              </div>
            ) : (
              <GlobalSearch sidebar />
            )}
          </div>
        </div>

        <nav
          aria-label="主导航"
          className="sidebar-scroll flex-1 overflow-x-hidden overflow-y-auto px-2 pb-2"
        >
          {nav(sidebarCollapsed)}
        </nav>

        <AccountRow collapsed={sidebarCollapsed} />
      </aside>

      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="flex w-[280px] max-w-[84vw] flex-col gap-0 border-r border-[var(--color-border)] bg-[var(--color-bg-sider)] p-0 lg:hidden"
        >
          <SheetTitle className="sr-only">主导航</SheetTitle>

          <div className="flex shrink-0 items-center justify-between gap-2 px-3 pt-3 pb-2">
            <div className="min-w-0 flex-1">
              <WorkspaceSwitcher collapsed={false} />
            </div>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" aria-label="关闭导航">
                <X />
              </Button>
            </SheetClose>
          </div>

          <div className="shrink-0 px-3 pb-2">
            <GlobalSearch sidebar />
          </div>

          <nav
            aria-label="主导航"
            className="sidebar-scroll flex-1 overflow-x-hidden overflow-y-auto px-2 pb-2"
          >
            {nav(false, true)}
          </nav>

          <AccountRow collapsed={false} />
        </SheetContent>
      </Sheet>
    </>
  )
}
