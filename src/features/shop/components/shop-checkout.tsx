'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from "@/lib/toast";
import dayjs from 'dayjs'
import { ArrowLeft, CheckCircle2, CreditCard } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toApiError } from '@/lib/api/envelope'
import { mallApi, orderCenterApi, paymentApi } from '@/lib/api/services/ecommerce'
import type { OcOrder, OcOrderItem, PaymentOrderDTO } from '@/lib/api/contracts/ecommerce'
import { useAuthStore } from '@/stores/useAuthStore'
import { cartTotal, loadCartLines } from '../lib/cart'

const CHANNELS = [
  { value: 'alipay', label: '支付宝' },
  { value: 'wechat', label: '微信支付' },
]

export default function ShopCheckout() {
  const userId = useAuthStore((state) => state.user?.id ?? null)
  const router = useRouter()
  const [receiverName, setReceiverName] = useState('')
  const [receiverPhone, setReceiverPhone] = useState('')
  const [receiverAddress, setReceiverAddress] = useState('')
  const [remark, setRemark] = useState('')
  const [channel, setChannel] = useState('alipay')
  const [result, setResult] = useState<{
    order: OcOrder
    payment: PaymentOrderDTO
  } | null>(null)

  const cartQuery = useQuery({
    queryKey: ['shop', 'cart', userId, 'lines'],
    queryFn: () => loadCartLines(userId!),
    enabled: !!userId,
  })

  const submitOrder = useMutation({
    mutationFn: async () => {
      const lines = cartQuery.data ?? []
      if (lines.length === 0) throw new Error('购物车为空')

      const total = cartTotal(lines)
      if (total <= 0 || lines.some((line) => line.price <= 0)) {
        throw new Error('购物车中存在未定价商品，请先维护商品价格后再结算')
      }
      const orderNo = 'SO' + dayjs().format('YYYYMMDDHHmmss') + Math.floor(
        Math.random() * 9000 + 1000
      )
      const items: OcOrderItem[] = lines.map((line) => ({
        productId: line.item.productId,
        skuId: line.item.skuId,
        productName: line.name,
        skuName: line.skuName,
        price: line.price,
        quantity: line.item.quantity,
        payableAmount: line.price * line.item.quantity,
      }))

      const order = await orderCenterApi.create(
        {
          orderNo,
          userId: userId!,
          channel: 'MALL',
          orderType: 'NORMAL',
          totalAmount: total,
          discountAmount: 0,
          shippingFee: 0,
          payableAmount: total,
          receiverName,
          receiverPhone,
          receiverAddress,
          remark,
        },
        items
      )

      const payment = await paymentApi.create({
        orderNo,
        userId: userId!,
        amount: order.payableAmount ?? total,
        paymentChannel: channel,
      })

      await mallApi.cart.clear(userId!).catch(() => undefined)
      return { order, payment }
    },
    onSuccess: (data) => {
      setResult(data)
      toast.success('订单已创建，支付单已生成')
    },
    onError: (error) => toast.error(toApiError(error).message),
  })

  if (!userId) {
    return (
      <div className="shop-empty">
        <p className="shop-empty__eyebrow">SIGN IN REQUIRED</p>
        <p className="mt-3 text-[15px] font-medium">请先登录</p>
        <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">登录后才能提交订单。</p>
        <Button asChild className="mt-5">
          <Link href="/login">去登录</Link>
        </Button>
      </div>
    )
  }

  const lines = cartQuery.data ?? []
  const total = cartTotal(lines)
  const ready = Boolean(
    receiverName.trim() && receiverPhone.trim() && receiverAddress.trim()
  )

  return (
    <div className="space-y-8">
      <Link
        href="/shop/cart"
        className="inline-flex items-center gap-1 text-xs text-[var(--shop-mute)] hover:text-[var(--shop-ink)]"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        返回购物车
      </Link>

      <header>
        <p className="shop-eyebrow">CHECKOUT</p>
        <h1 className="shop-page-title mt-2">确认订单</h1>
      </header>

      {cartQuery.isLoading ? (
        <div className="shop-skeleton h-64" />
      ) : lines.length === 0 ? (
        <div className="shop-empty">
          <p className="shop-empty__eyebrow">EMPTY CART</p>
          <p className="mt-3 text-[15px] font-medium">购物车为空，无法结算</p>
          <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">先挑几件商品，再回来下单。</p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/shop">去逛逛</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="space-y-8">
            <section>
              <div className="shop-step">
                <span className="shop-step__n">01</span>
                <h2 className="text-lg font-semibold">收货信息</h2>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="收货人">
                  <Input
                    value={receiverName}
                    onChange={(event) => setReceiverName(event.target.value)}
                    placeholder="请输入收货人姓名"
                    className="h-10 bg-white"
                  />
                </Field>
                <Field label="手机号">
                  <Input
                    value={receiverPhone}
                    onChange={(event) => setReceiverPhone(event.target.value)}
                    placeholder="请输入手机号"
                    className="h-10 bg-white"
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="收货地址">
                    <Input
                      value={receiverAddress}
                      onChange={(event) => setReceiverAddress(event.target.value)}
                      placeholder="省 / 市 / 区 / 详细地址"
                      className="h-10 bg-white"
                    />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="订单备注">
                    <Textarea
                      value={remark}
                      onChange={(event) => setRemark(event.target.value)}
                      rows={2}
                      placeholder="可选"
                      className="bg-white"
                    />
                  </Field>
                </div>
              </div>
            </section>

            <section>
              <div className="shop-step">
                <span className="shop-step__n">02</span>
                <h2 className="text-lg font-semibold">支付方式</h2>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {CHANNELS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setChannel(option.value)}
                    aria-pressed={channel === option.value}
                    className="shop-choice flex items-center gap-2"
                    data-active={channel === option.value}
                  >
                    <CreditCard className="size-4" aria-hidden />
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="shop-meta mt-3 leading-5">
                选择渠道后会生成对应的支付单，付款结果由渠道回调同步。
              </p>
            </section>
          </div>

          <aside className="h-fit lg:sticky lg:top-28">
            <div className="shop-receipt">
              <p className="shop-eyebrow">ORDER SUMMARY</p>

              <div className="mt-4 space-y-3">
                {lines.map((line) => (
                  <div key={line.item.id} className="flex items-center gap-3">
                    <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden bg-[var(--shop-well)]">
                      {line.image ? (
                        <img src={line.image} alt={line.name} className="size-full object-cover" />
                      ) : (
                        <span className="font-serif text-lg text-[var(--shop-ink)]/20" aria-hidden>
                          {line.name.slice(0, 1)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{line.name}</p>
                      <p className="shop-meta mt-0.5">
                        {(line.skuName || 'SKU ' + line.item.skuId) + ' × ' + line.item.quantity}
                      </p>
                    </div>
                    <p className="shop-price text-xs">
                      ¥{(line.price * line.item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="shop-receipt__rule" />

              <div className="shop-receipt__row">
                <span>商品合计</span>
                <span className="tabular-nums">¥{total.toFixed(2)}</span>
              </div>
              <div className="shop-receipt__row">
                <span>运费</span>
                <span className="tabular-nums">¥0.00</span>
              </div>

              <div className="shop-receipt__rule" />

              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm">应付金额</span>
                <span className="shop-price shop-price--total">¥{total.toFixed(2)}</span>
              </div>

              <Button
                className="mt-5 h-11 w-full"
                disabled={submitOrder.isPending || !ready}
                onClick={() => submitOrder.mutate()}
              >
                {submitOrder.isPending ? '提交中…' : '提交订单并创建支付单'}
              </Button>

              <p className="shop-meta mt-3 leading-5">
                创建订单后会生成支付单，不会跳转真实支付网关。
              </p>
            </div>
          </aside>
        </div>
      )}

      <Dialog open={!!result} onOpenChange={(open) => !open && setResult(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-5 text-[var(--color-success)]" />
              订单创建成功
            </DialogTitle>
            <DialogDescription>订单号 {result?.order.orderNo}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 rounded-lg bg-[var(--color-bg-sunken)] p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--color-text-secondary)]">应付金额</span>
              <span className="font-semibold tabular-nums">
                ¥{Number(result?.order.payableAmount ?? 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--color-text-secondary)]">支付单号</span>
              <span className="font-mono text-xs">{result?.payment.paymentNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--color-text-secondary)]">支付渠道</span>
              <span>{result?.payment.paymentChannel}</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" asChild>
              <Link href="/shop/orders">稍后支付</Link>
            </Button>
            <Button onClick={() => router.push('/shop/orders')}>查看我的订单</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-[var(--shop-ink-soft)]">{label}</Label>
      {children}
    </div>
  )
}
