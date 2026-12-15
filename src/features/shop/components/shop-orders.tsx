'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from "@/lib/toast";
import { ChevronLeft, ChevronRight, ReceiptText } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toApiError } from '@/lib/api/envelope'
import { orderCenterApi, paymentApi } from '@/lib/api/services/ecommerce'
import type { OcOrder } from '@/lib/api/contracts/ecommerce'
import { useAuthStore } from '@/stores/useAuthStore'
import {
  formatAmount,
  formatDateTime,
  orderCenterStatusMap,
  statusMeta,
} from '@/features/ecommerce/lib/status'

const PAGE_SIZE = 10
const ALL = '__all__'

export default function ShopOrders() {
  const userId = useAuthStore((state) => state.user?.id ?? null)
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<number | undefined>()
  const [detail, setDetail] = useState<OcOrder | null>(null)
  const [cancelTarget, setCancelTarget] = useState<OcOrder | null>(null)
  const [cancelReason, setCancelReason] = useState('')

  const ordersQuery = useQuery({
    queryKey: ['shop', 'orders', userId, page, status],
    queryFn: () =>
      orderCenterApi.page({
        page,
        size: PAGE_SIZE,
        userId: userId!,
        status,
      }),
    enabled: !!userId,
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['shop', 'orders'] })
  }

  const payOrder = useMutation({
    mutationFn: (order: OcOrder) =>
      paymentApi.create({
        orderNo: order.orderNo,
        userId: order.userId,
        amount: order.payableAmount ?? order.totalAmount ?? 0,
        paymentChannel: 'alipay',
      }),
    onSuccess: (payment) => {
      // 订单置「已支付」只能由支付渠道回调经 ecom-payment 验签后触发；
      // 这里只创建支付单，等待渠道回调，不做前后端模拟支付。
      toast.success(
        '支付单 ' + payment.paymentNo + ' 已创建，请在支付渠道完成付款，回调后订单会自动更新'
      )
      invalidate()
    },
    onError: (error) => toast.error(toApiError(error).message),
  })

  const confirmOrder = useMutation({
    mutationFn: (orderNo: string) => orderCenterApi.confirm(orderNo),
    onSuccess: () => {
      toast.success('已确认收货')
      invalidate()
    },
    onError: (error) => toast.error(toApiError(error).message),
  })

  const cancelOrder = useMutation({
    mutationFn: () => orderCenterApi.cancel(cancelTarget!.orderNo, cancelReason),
    onSuccess: () => {
      toast.success('订单已取消')
      setCancelTarget(null)
      setCancelReason('')
      invalidate()
    },
    onError: (error) => toast.error(toApiError(error).message),
  })

  if (!userId) {
    return (
      <div className="shop-empty">
        <p className="shop-empty__eyebrow">SIGN IN REQUIRED</p>
        <p className="mt-3 text-[15px] font-medium">请先登录</p>
        <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">登录后即可查看订单与支付进度。</p>
        <Button asChild className="mt-5">
          <Link href="/login">去登录</Link>
        </Button>
      </div>
    )
  }

  const orders = ordersQuery.data?.records ?? []
  const total = ordersQuery.data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="shop-eyebrow">MY ORDERS</p>
          <h1 className="shop-page-title mt-2">我的订单</h1>
        </div>
        <div className="flex items-center gap-4">
          <p className="shop-meta">共 {total} 笔</p>
          <Select
            value={status === undefined ? ALL : String(status)}
            onValueChange={(value) => {
              setStatus(value === ALL ? undefined : Number(value))
              setPage(1)
            }}
          >
            <SelectTrigger className="h-9 w-36 text-xs" aria-label="按状态筛选订单">
              <SelectValue placeholder="全部状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部状态</SelectItem>
              {Object.entries(orderCenterStatusMap).map(([value, meta]) => (
                <SelectItem key={value} value={value}>
                  {meta.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      {ordersQuery.isLoading ? (
        <div className="space-y-3">
          <div className="shop-skeleton h-36" />
          <div className="shop-skeleton h-36" />
        </div>
      ) : ordersQuery.isError ? (
        <div className="shop-empty">
          <p className="shop-empty__eyebrow">ORDERS UNAVAILABLE</p>
          <p className="mt-3 text-sm font-medium">订单暂时取不到</p>
          <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">
            刷新页面再试；如果一直这样，联系平台管理员。
          </p>
        </div>
      ) : orders.length === 0 ? (
        <div className="shop-empty">
          <p className="shop-empty__eyebrow">NO ORDERS YET</p>
          <p className="mt-3 text-sm font-medium">还没有订单</p>
          <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">
            下单后，订单和支付进度会出现在这里。
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/shop">去逛逛</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const meta = statusMeta(orderCenterStatusMap, order.status)
            return (
              <article key={order.orderNo} className="shop-receipt">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="shop-meta">{order.orderNo}</span>
                    <Badge variant={meta.tone}>{meta.label}</Badge>
                  </div>
                  <span className="shop-meta">{formatDateTime(order.createdAt)}</span>
                </div>

                <div className="shop-receipt__rule" />

                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="min-w-[200px] flex-1 text-xs leading-6 text-[var(--shop-ink-soft)]">
                    <p>
                      收货人：{order.receiverName || '—'} {order.receiverPhone || ''}
                    </p>
                    <p className="line-clamp-1">{order.receiverAddress || '未填写收货地址'}</p>
                  </div>
                  <div className="text-right">
                    <p className="shop-eyebrow">应付金额</p>
                    <p className="shop-price shop-price--row mt-1">
                      {formatAmount(order.payableAmount)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setDetail(order)}>
                    <ReceiptText />
                    详情
                  </Button>
                  {order.status === 1 && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => setCancelTarget(order)}>
                        取消订单
                      </Button>
                      <Button
                        size="sm"
                        disabled={payOrder.isPending}
                        onClick={() => payOrder.mutate(order)}
                      >
                        立即支付
                      </Button>
                    </>
                  )}
                  {order.status === 5 && (
                    <Button
                      size="sm"
                      disabled={confirmOrder.isPending}
                      onClick={() => confirmOrder.mutate(order.orderNo)}
                    >
                      确认收货
                    </Button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            <ChevronLeft />
            上一页
          </Button>
          <span className="shop-meta">
            第 {page} / {pageCount} 页
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pageCount}
            onClick={() => setPage((value) => value + 1)}
          >
            下一页
            <ChevronRight />
          </Button>
        </div>
      )}

      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>订单详情</DialogTitle>
            <DialogDescription>{detail?.orderNo}</DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="space-y-1.5 text-xs">
              <Row label="状态" value={statusMeta(orderCenterStatusMap, detail.status).label} />
              <Row label="渠道" value={detail.channel || '—'} />
              <Row label="商品总额" value={formatAmount(detail.totalAmount)} />
              <Row label="优惠金额" value={formatAmount(detail.discountAmount)} />
              <Row label="运费" value={formatAmount(detail.shippingFee)} />
              <Row label="应付金额" value={formatAmount(detail.payableAmount)} />
              <Row label="收货人" value={detail.receiverName || '—'} />
              <Row label="联系电话" value={detail.receiverPhone || '—'} />
              <Row label="收货地址" value={detail.receiverAddress || '—'} />
              <Row label="备注" value={detail.remark || '—'} />
              <Row label="创建时间" value={formatDateTime(detail.createdAt)} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetail(null)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!cancelTarget} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>取消订单</DialogTitle>
            <DialogDescription>{cancelTarget?.orderNo}</DialogDescription>
          </DialogHeader>
          <Input
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            placeholder="取消原因（可选）"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              返回
            </Button>
            <Button
              variant="destructive"
              disabled={cancelOrder.isPending}
              onClick={() => cancelOrder.mutate()}
            >
              确认取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 rounded-md bg-[var(--color-bg-sunken)] px-3 py-2">
      <span className="text-[var(--color-text-secondary)]">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  )
}
