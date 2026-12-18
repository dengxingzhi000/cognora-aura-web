'use client'

import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from "@/lib/toast";
import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { toApiError } from '@/lib/api/envelope'
import { mallApi } from '@/lib/api/services/ecommerce'
import { useAuthStore } from '@/stores/useAuthStore'
import { cartTotal, loadCartLines } from '../lib/cart'

export default function ShopCart() {
  const userId = useAuthStore((state) => state.user?.id ?? null)
  const queryClient = useQueryClient()

  const cartQuery = useQuery({
    queryKey: ['shop', 'cart', userId, 'lines'],
    queryFn: () => loadCartLines(userId!),
    enabled: !!userId,
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['shop', 'cart'] })
  }

  const updateQuantity = useMutation({
    mutationFn: ({ cartItemId, quantity }: { cartItemId: number; quantity: number }) =>
      mallApi.cart.updateQuantity(cartItemId, userId!, quantity),
    onSuccess: invalidate,
    onError: (error) => toast.error(toApiError(error).message),
  })

  const removeItem = useMutation({
    mutationFn: (cartItemId: number) => mallApi.cart.remove(cartItemId, userId!),
    onSuccess: () => {
      toast.success('已移出购物车')
      invalidate()
    },
    onError: (error) => toast.error(toApiError(error).message),
  })

  const clearCart = useMutation({
    mutationFn: () => mallApi.cart.clear(userId!),
    onSuccess: () => {
      toast.success('购物车已清空')
      invalidate()
    },
    onError: (error) => toast.error(toApiError(error).message),
  })

  if (!userId) {
    return (
      <EmptyState
        eyebrow="SIGN IN REQUIRED"
        title="请先登录"
        description="登录后即可查看购物车、下单与支付。"
        actionLabel="去登录"
        actionHref="/login"
      />
    )
  }

  if (cartQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-40 bg-[var(--shop-well)]" />
        <div className="shop-skeleton h-64" />
      </div>
    )
  }

  if (cartQuery.isError) {
    return (
      <EmptyState
        eyebrow="CART UNAVAILABLE"
        title="购物车加载失败"
        description="刷新页面再试；如果一直这样，联系平台管理员。"
        actionLabel="返回商城"
        actionHref="/shop"
      />
    )
  }

  const lines = cartQuery.data ?? []
  if (lines.length === 0) {
    return (
      <EmptyState
        eyebrow="EMPTY CART"
        title="购物车还是空的"
        description="去挑几件商品，加进来再结算。"
        actionLabel="去逛逛"
        actionHref="/shop"
      />
    )
  }

  const total = cartTotal(lines)
  const count = lines.reduce((sum, line) => sum + line.item.quantity, 0)

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="shop-eyebrow">SHOPPING CART</p>
          <h1 className="shop-page-title mt-2">购物车</h1>
        </div>
        <div className="flex items-center gap-4">
          <p className="shop-meta">共 {count} 件</p>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs text-[var(--shop-mute)] underline-offset-4 hover:text-[var(--shop-ink)] hover:underline disabled:opacity-50"
            disabled={clearCart.isPending}
            onClick={() => clearCart.mutate()}
          >
            <Trash2 className="size-3.5" aria-hidden />
            清空购物车
          </button>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="border-t border-[var(--shop-rule)]">
          {lines.map((line) => (
            <div
              key={line.item.id}
              className="flex flex-wrap items-center gap-4 border-b border-[var(--shop-rule)] py-4"
            >
              <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden bg-[var(--shop-well)]">
                {line.image ? (
                  <img src={line.image} alt={line.name} className="size-full object-cover" />
                ) : (
                  <span className="font-serif text-2xl text-[var(--shop-ink)]/20" aria-hidden>
                    {line.name.slice(0, 1)}
                  </span>
                )}
              </div>

              <div className="min-w-[160px] flex-1">
                <p className="text-sm leading-snug font-medium">{line.name}</p>
                <p className="shop-meta mt-1">{line.skuName || 'SKU ' + line.item.skuId}</p>
                <p className="shop-price shop-price--row mt-2">¥{line.price.toFixed(2)}</p>
              </div>

              <div className="flex items-center border border-[var(--shop-rule)]">
                <button
                  type="button"
                  className="flex size-8 items-center justify-center transition-colors hover:bg-[var(--shop-well)] disabled:opacity-40"
                  aria-label="减少数量"
                  disabled={line.item.quantity <= 1 || updateQuantity.isPending}
                  onClick={() =>
                    updateQuantity.mutate({
                      cartItemId: line.item.id,
                      quantity: line.item.quantity - 1,
                    })
                  }
                >
                  <Minus className="size-3.5" aria-hidden />
                </button>
                <span className="w-9 text-center text-xs tabular-nums">
                  {line.item.quantity}
                </span>
                <button
                  type="button"
                  className="flex size-8 items-center justify-center transition-colors hover:bg-[var(--shop-well)] disabled:opacity-40"
                  aria-label="增加数量"
                  disabled={updateQuantity.isPending}
                  onClick={() =>
                    updateQuantity.mutate({
                      cartItemId: line.item.id,
                      quantity: line.item.quantity + 1,
                    })
                  }
                >
                  <Plus className="size-3.5" aria-hidden />
                </button>
              </div>

              <div className="ml-auto text-right">
                <p className="shop-price shop-price--row">
                  ¥{(line.price * line.item.quantity).toFixed(2)}
                </p>
                <button
                  type="button"
                  className="mt-1 text-xs text-[var(--shop-mute)] hover:text-[var(--color-error)] disabled:opacity-50"
                  disabled={removeItem.isPending}
                  onClick={() => removeItem.mutate(line.item.id)}
                >
                  移除
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="h-fit lg:sticky lg:top-28">
          <div className="shop-receipt">
            <p className="shop-eyebrow">ORDER SUMMARY</p>

            <div className="mt-4">
              <div className="shop-receipt__row">
                <span>商品件数</span>
                <span className="tabular-nums">{count} 件</span>
              </div>
              <div className="shop-receipt__row">
                <span>商品合计</span>
                <span className="tabular-nums">¥{total.toFixed(2)}</span>
              </div>
              <div className="shop-receipt__row">
                <span>运费</span>
                <span className="tabular-nums">¥0.00</span>
              </div>
            </div>

            <div className="shop-receipt__rule" />

            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-[var(--shop-ink)]">应付合计</span>
              <span className="shop-price shop-price--total">¥{total.toFixed(2)}</span>
            </div>

            <Button asChild className="mt-5 h-11 w-full">
              <Link href="/shop/checkout">
                去结算
                <ArrowRight />
              </Link>
            </Button>

            <p className="shop-meta mt-3 leading-5">
              提交订单后生成支付单，付款经支付渠道回调后订单状态自动更新。
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function EmptyState({
  eyebrow,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  eyebrow: string
  title: string
  description: string
  actionLabel: string
  actionHref: string
}) {
  return (
    <div className="shop-empty">
      <p className="shop-empty__eyebrow">{eyebrow}</p>
      <p className="mt-3 text-[15px] font-medium">{title}</p>
      <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">{description}</p>
      <Button asChild className="mt-5">
        <Link href={actionHref}>{actionLabel}</Link>
      </Button>
    </div>
  )
}
