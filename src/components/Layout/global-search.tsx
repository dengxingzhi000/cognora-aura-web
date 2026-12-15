'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { Search, SearchX } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { appMenuItems, type AppMenuItem } from './menu-config'

interface SearchEntry {
  key: string
  label: string
  group?: string
}

function flatten(
  items: AppMenuItem[],
  group?: string,
  acc: SearchEntry[] = []
): SearchEntry[] {
  for (const item of items) {
    const nextGroup = item.children?.length ? item.label : group
    if (item.key.startsWith('/')) {
      acc.push({ key: item.key, label: item.label, group: nextGroup })
    }
    if (item.children?.length) flatten(item.children, nextGroup, acc)
  }
  return acc
}

interface GlobalSearchProps {
  /** Icon-only trigger for the mobile top bar. */
  compact?: boolean
  /** Sidebar "Find" row: full width, F shortcut. */
  sidebar?: boolean
}

/**
 * Vercel-style Find: a sidebar row (F) or icon trigger opening a command
 * palette. It searches every navigable menu entry; Cmd/Ctrl+K works anywhere.
 */
export function GlobalSearch({ compact = false, sidebar = false }: GlobalSearchProps) {
  const router = useRouter()
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const entries = useMemo(() => flatten(appMenuItems), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
        return
      }
      if (sidebar && !typing && !event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sidebar])

  const go = (key: string) => {
    setOpen(false)
    router.push('/' + locale + key)
  }

  const trigger = compact ? (
    <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="搜索页面">
      <Search />
    </Button>
  ) : sidebar ? (
    <Button
      variant="outline"
      onClick={() => setOpen(true)}
      className="text-muted-foreground hover:bg-[var(--color-bg-sunken)] h-8 w-full justify-start gap-2 border-[var(--color-border)] bg-transparent font-normal"
      aria-label="查找页面"
    >
      <Search className="size-3.5" />
      <span className="text-sm">查找…</span>
      <kbd className="ml-auto rounded border border-[var(--color-border)] px-1 font-mono text-xs text-[var(--color-text-tertiary)]">
        F
      </kbd>
    </Button>
  ) : (
    <Button
      variant="outline"
      onClick={() => setOpen(true)}
      className="text-muted-foreground h-8 w-full max-w-sm justify-start gap-2 font-normal"
      aria-label="搜索页面"
    >
      <Search className="size-3.5" />
      <span className="truncate text-xs">搜索页面…</span>
      <kbd className="ml-auto hidden rounded border border-[var(--color-border)] px-1 font-mono text-xs text-[var(--color-text-tertiary)] lg:inline">
        Ctrl K
      </kbd>
    </Button>
  )

  return (
    <>
      {trigger}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-lg" showCloseButton={false}>
          <DialogTitle className="sr-only">查找页面</DialogTitle>
          <Command>
            <CommandInput placeholder="查找页面、模块…" />
            <CommandList className="max-h-[360px]">
              <CommandEmpty>
                <div className="flex flex-col items-center gap-1 py-2 text-center">
                  <SearchX className="size-5 text-[var(--color-text-tertiary)]" />
                  <span className="text-sm text-foreground">没有匹配的页面</span>
                  <span className="text-xs text-[var(--color-text-secondary)]">
                    试试搜索模块名，例如「订单」「权限」
                  </span>
                </div>
              </CommandEmpty>
              <CommandGroup heading="导航">
                {entries.map((entry) => (
                  <CommandItem
                    key={entry.key}
                    value={entry.key}
                    keywords={[entry.label, entry.group ?? '']}
                    onSelect={() => go(entry.key)}
                  >
                    <Search className="text-muted-foreground size-3.5" />
                    <span className="flex-1 truncate">{entry.label}</span>
                    <span className="text-muted-foreground text-xs">
                      {entry.group}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  )
}
