'use client'

import { ReactNode, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { LogOut, LayoutDashboard, Search, ShoppingBag } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { mallApi } from '@/lib/api/services/ecommerce'
import { useAuthStore } from '@/stores/useAuthStore'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/shop', label: '首页' },
  { href: '/shop/search', label: '全部商品' },
  { href: '/shop/orders', label: '我的订单' },
  { href: '/shop/member', label: '会员中心' },
]

function stripLocale(pathname: string) {
  return pathname.replace(/^\/[a-z]{2}-[A-Z]{2}/, '') || pathname
}

function isActive(pathname: string, href: string) {
  if (href === '/shop') return pathname === '/shop'
  if (href === '/shop/search') {
    return pathname.startsWith('/shop/search') || pathname.startsWith('/shop/product')
  }
  return pathname.startsWith(href)
}

export default function ShopShell({ children }: { children: ReactNode }) {
  const pathname = stripLocale(usePathname() ?? '')
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const [keyword, setKeyword] = useState('')

  const cartQuery = useQuery({
    queryKey: ['shop', 'cart', user?.id],
    queryFn: () => mallApi.cart.get(user!.id),
    enabled: !!user?.id,
  })

  const cartCount = (cartQuery.data ?? []).reduce((sum, item) => sum + item.quantity, 0)

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = keyword.trim()
    router.push(trimmed ? '/shop/search?keyword=' + encodeURIComponent(trimmed) : '/shop/search')
  }

  const searchField = (
    <form className="shop-search w-full" onSubmit={submitSearch} role="search">
      <Search className="size-4 shrink-0 text-[var(--shop-faint)]" aria-hidden />
      <input
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        placeholder="搜索商品名称、编码或品牌"
        aria-label="搜索商品"
      />
    </form>
  )

  return (
    <div className="shop-root min-h-screen">
      <div className="shop-announce">
        <div className="shop-container flex h-9 items-center justify-between gap-4">
          <p className="truncate">SCM Mall · 供应链直供 · 实价标品</p>
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden text-white/45 sm:inline">多租户电商前台</span>
            <Link href="/dashboard" className="inline-flex items-center gap-1">
              <LayoutDashboard className="size-3" aria-hidden />
              运营后台
            </Link>
          </div>
        </div>
      </div>

      <header className="shop-header">
        <div className="shop-container flex h-16 items-center gap-5">
          <Link href="/shop" className="shop-wordmark" aria-label="SCM Mall 商城首页">
            <span className="shop-wordmark__mark" aria-hidden>
              S
            </span>
            <span>
              SCM <span className="text-[var(--shop-violet)]">Mall</span>
            </span>
          </Link>

          <nav className="ml-2 hidden items-center gap-6 md:flex" aria-label="商城导航">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="shop-navlink"
                data-active={isActive(pathname, item.href)}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto hidden w-56 shrink-0 lg:block xl:w-72">{searchField}</div>

          <div className="ml-auto flex items-center gap-1 lg:ml-4">
            <Link
              href="/shop/cart"
              className="relative inline-flex size-9 items-center justify-center text-[var(--shop-ink)] transition-colors hover:text-[var(--shop-violet)]"
              aria-label={cartCount > 0 ? '购物车，' + cartCount + ' 件商品' : '购物车'}
            >
              <ShoppingBag className="size-[18px]" aria-hidden />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 right-0 flex min-w-4 items-center justify-center bg-[var(--shop-violet-fill)] px-1 text-xs leading-4 text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            <span className="hidden max-w-28 truncate text-xs text-[var(--shop-mute)] sm:inline">
              {user?.displayName || user?.username || '未登录'}
            </span>

            <Button
              variant="ghost"
              size="icon"
              aria-label="退出登录"
              onClick={() => {
                logout()
                window.location.replace('/login')
              }}
            >
              <LogOut />
            </Button>
          </div>
        </div>

        <div className="shop-container pb-3 lg:hidden">{searchField}</div>

        <nav
          className="shop-container flex gap-5 overflow-x-auto pb-2 md:hidden"
          aria-label="商城导航"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn('shop-navlink shrink-0 whitespace-nowrap')}
              data-active={isActive(pathname, item.href)}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="shop-container py-10">{children}</main>

      <footer className="mt-16 border-t border-[var(--shop-rule)]">
        <div className="shop-container flex flex-col gap-8 py-10 sm:flex-row sm:justify-between">
          <div>
            <p className="shop-wordmark">
              <span className="shop-wordmark__mark" aria-hidden>
                S
              </span>
              <span>
                SCM <span className="text-[var(--shop-violet)]">Mall</span>
              </span>
            </p>
            <p className="shop-meta mt-3 max-w-[38ch] leading-5">
              商品、库存、订单与支付实时联动的多租户电商前台。
            </p>
          </div>

          <div className="flex gap-12">
            <div className="space-y-2">
              <p className="shop-eyebrow">导购</p>
              <Link href="/shop/search" className="block text-xs text-[var(--shop-ink-soft)] hover:text-[var(--shop-ink)]">
                全部商品
              </Link>
              <Link href="/shop/cart" className="block text-xs text-[var(--shop-ink-soft)] hover:text-[var(--shop-ink)]">
                购物车
              </Link>
            </div>
            <div className="space-y-2">
              <p className="shop-eyebrow">账户</p>
              <Link href="/shop/orders" className="block text-xs text-[var(--shop-ink-soft)] hover:text-[var(--shop-ink)]">
                我的订单
              </Link>
              <Link href="/shop/member" className="block text-xs text-[var(--shop-ink-soft)] hover:text-[var(--shop-ink)]">
                会员中心
              </Link>
            </div>
          </div>
        </div>
        <div className="shop-container flex flex-wrap items-center justify-between gap-2 border-t border-[var(--shop-rule)] py-4">
          <p className="shop-meta">SCM Mall · 多租户电商前台</p>
          <p className="shop-meta">价格与库存以商品服务实时数据为准</p>
        </div>
      </footer>
    </div>
  )
}
