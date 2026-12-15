'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Ban, ChevronDown } from 'lucide-react'

import { ActivityTimeline, type TimelineEntry } from '@/components/ui/activity-timeline'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DescriptionList } from '@/components/ui/description-list'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  useCancelOrder,
  useOrderDetail,
  useOrderStatusHistory,
  useUpdateOrderStatus,
} from '../hooks'
import { orderService } from '../services/order.service'
import { formatDateTime } from '../lib/mappers'
import type { OrderStatus } from '../types'
import OrderStatusFlow from './order-status-flow'

interface OrderDetailProps { id: string }

/** Mirrors OrderStatus.canTransitionTo() in scm-order; cancellation goes through its own endpoint. */
const NEXT_STATUSES: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING_PAYMENT: ['PAID'],
  PAID: ['PENDING_SHIP', 'REFUNDING'],
  PENDING_SHIP: ['SHIPPED', 'REFUNDING'],
  SHIPPED: ['IN_TRANSIT', 'REFUNDING'],
  IN_TRANSIT: ['DELIVERED', 'REFUNDING'],
  DELIVERED: ['COMPLETED', 'REFUNDING'],
  REFUNDING: ['REFUNDED'],
}

const CANCELABLE: OrderStatus[] = ['PENDING_PAYMENT', 'PAID']

const TONE: Record<string, 'success' | 'destructive' | 'warning' | 'info' | 'secondary'> = {
  green: 'success',
  red: 'destructive',
  orange: 'warning',
  blue: 'info',
}

export default function OrderDetail({ id }: OrderDetailProps) {
  const { data: order, isLoading } = useOrderDetail(id)
  const { data: history } = useOrderStatusHistory(id)
  const updateStatus = useUpdateOrderStatus()
  const cancelOrder = useCancelOrder()
  const router = useRouter()
  const statusFlow = orderService.getStatusFlow()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')

  if (isLoading && !order) {
    return (
      <Card>
        <CardContent className="space-y-3 py-6">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-5 w-full" />
          ))}
        </CardContent>
      </Card>
    )
  }
  if (!order) return <EmptyState title="订单不存在" />

  const timelineItems: TimelineEntry[] = (history ?? []).map((row) => {
    const label =
      row.toStatusName ||
      (row.toStatus ? statusFlow[row.toStatus]?.label : '') ||
      row.toStatus ||
      '-'
    const detail = [
      formatDateTime(row.transitionedAt),
      row.operatorName ? '· ' + row.operatorName : '',
      row.remark ? '· ' + row.remark : '',
    ]
      .filter(Boolean)
      .join(' ')

    return {
      id: row.id,
      text: label + ' ' + detail,
      tone:
        row.toStatus === 'COMPLETED'
          ? 'success'
          : row.toStatus === 'CANCELLED' || row.toStatus === 'REFUNDED'
            ? 'error'
            : 'default',
    }
  })

  if (timelineItems.length === 0) {
    timelineItems.push({ text: '创建订单 ' + order.createdAt })
    if (order.payTime) timelineItems.push({ text: '付款 ' + order.payTime, tone: 'success' })
    if (order.shipTime) timelineItems.push({ text: '发货 ' + order.shipTime, tone: 'success' })
    if (order.completeTime) timelineItems.push({ text: '完成 ' + order.completeTime, tone: 'success' })
  }
  if (order.cancelTime) {
    timelineItems.push({
      text: '取消 ' + order.cancelTime + (order.cancelReason ? ' · ' + order.cancelReason : ''),
      tone: 'error',
    })
  }

  const cfg = statusFlow[order.status]
  const nextStatuses = NEXT_STATUSES[order.status] ?? []
  const canCancel = CANCELABLE.includes(order.status)

  const submitCancel = async () => {
    if (!cancelReason.trim()) return
    await cancelOrder.mutateAsync({ id: order.id, reason: cancelReason.trim() })
    setCancelOpen(false)
    setCancelReason('')
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="订单履约"
        title="订单详情"
        description={'订单号 ' + order.orderNo + ' · 下单用户 ' + order.username}
        actions={
          <div className="flex items-center gap-2">
            {nextStatuses.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" disabled={updateStatus.isPending}>
                    状态流转
                    <ChevronDown />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>选择目标状态</DropdownMenuLabel>
                  {nextStatuses.map((status) => (
                    <DropdownMenuItem
                      key={status}
                      onSelect={() => updateStatus.mutate({ id: order.id, status })}
                    >
                      {statusFlow[status]?.label ?? status}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {canCancel && (
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                disabled={cancelOrder.isPending}
                onClick={() => setCancelOpen(true)}
              >
                <Ban />
                取消订单
              </Button>
            )}
            <Button variant="outline" onClick={() => router.push('/order')}>
              <ArrowLeft />
              返回列表
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="overview" className="gap-4">
        <TabsList>
          <TabsTrigger value="overview">概览</TabsTrigger>
          <TabsTrigger value="items">商品明细</TabsTrigger>
          <TabsTrigger value="timeline">订单日志</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <OrderStatusFlow status={order.status} />

          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
        </CardHeader>
        <CardContent>
          <DescriptionList
            items={[
              { label: '订单号', value: order.orderNo },
              {
                label: '状态',
                value: (
                  <Badge variant={TONE[cfg?.color ?? ''] ?? 'secondary'}>
                    {order.statusLabel}
                  </Badge>
                ),
              },
              { label: '下单用户', value: order.username },
              { label: '来源', value: order.orderSource || '-' },
              { label: '订单金额', value: '¥' + order.totalAmount.toLocaleString() },
              { label: '优惠', value: '¥' + order.discountAmount.toLocaleString() },
              { label: '运费', value: '¥' + order.freightAmount.toLocaleString() },
              { label: '应付金额', value: '¥' + order.payableAmount.toLocaleString() },
              { label: '实付金额', value: '¥' + order.paidAmount.toLocaleString() },
              { label: '运单号', value: order.waybillNo || '-' },
              { label: '收货地址', value: order.shippingAddress || '-', span: 2 },
              { label: '买家留言', value: order.buyerMessage || '-', span: 2 },
              { label: '创建时间', value: order.createdAt },
              { label: '更新时间', value: order.updatedAt },
            ]}
          />
        </CardContent>
      </Card>

        </TabsContent>

        <TabsContent value="items">
          <Card>
            <CardHeader>
              <CardTitle>商品明细</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU编码</TableHead>
                <TableHead>商品名称</TableHead>
                <TableHead numeric>单价</TableHead>
                <TableHead numeric>数量</TableHead>
                <TableHead numeric>小计</TableHead>
                <TableHead numeric>已退数量</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(order.items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono text-xs">{item.skuCode}</TableCell>
                  <TableCell>{item.productName}</TableCell>
                  <TableCell numeric>¥{item.unitPrice.toLocaleString()}</TableCell>
                  <TableCell numeric>{item.quantity}</TableCell>
                  <TableCell numeric>¥{item.totalPrice.toLocaleString()}</TableCell>
                  <TableCell numeric>{item.refundQuantity}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {(order.items ?? []).length === 0 && (
            <EmptyState compact title="暂无商品明细" />
          )}
        </CardContent>
      </Card>

        </TabsContent>

        <TabsContent value="timeline">
          <Card>
            <CardHeader>
              <CardTitle>订单日志</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityTimeline items={timelineItems} />
        </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>取消订单</DialogTitle>
            <DialogDescription>
              取消后订单不可恢复，取消原因会写入订单日志。
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            placeholder="请输入取消原因"
            maxLength={200}
            rows={3}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              返回
            </Button>
            <Button
              variant="destructive"
              disabled={!cancelReason.trim() || cancelOrder.isPending}
              onClick={submitCancel}
            >
              确认取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
