'use client'

import { TableLoading } from '@/components/ui/table-shell'
import { EmptyState } from '@/components/ui/empty-state'
import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DescriptionList } from '@/components/ui/description-list'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { usePurchaseOrderDetail } from '../hooks'
import { purchaseService } from '../services/purchase.service'

interface Props { id: string }

const TONE: Record<string, 'success' | 'destructive' | 'warning' | 'info' | 'secondary'> = {
  green: 'success',
  red: 'destructive',
  orange: 'warning',
  blue: 'info',
}

export default function PurchaseOrderDetail({ id }: Props) {
  const { data: order, isLoading } = usePurchaseOrderDetail(id)
  const router = useRouter()
  const statusMap = purchaseService.getStatusMap()
  if (!order) return null

  const cfg = statusMap[order.status]

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="采购协同"
        title="采购单详情"
        description={'采购单号 ' + order.purchaseNo + ' · 供应商 ' + order.supplierName}
        actions={
          <Button variant="outline" onClick={() => router.push('/purchase')}>
            <ArrowLeft />
            返回列表
          </Button>
        }
      />

      <Tabs defaultValue="overview" className="gap-4">
        <TabsList>
          <TabsTrigger value="overview">概览</TabsTrigger>
          <TabsTrigger value="items">采购明细</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <TableLoading className="p-0" rows={4} />
          ) : (
            <DescriptionList
              items={[
                { label: '采购单号', value: order.purchaseNo },
                {
                  label: '状态',
                  value: cfg ? (
                    <Badge variant={TONE[cfg.color] ?? 'secondary'}>{cfg.label}</Badge>
                  ) : (
                    '-'
                  ),
                },
                { label: '供应商', value: order.supplierName },
                {
                  label: '总金额',
                  value: order.totalAmount != null ? '¥' + order.totalAmount.toLocaleString() : '-',
                },
                { label: '创建时间', value: order.createdAt },
              ]}
            />
          )}
        </CardContent>
      </Card>

        </TabsContent>

        <TabsContent value="items">
          <Card>
            <CardHeader>
              <CardTitle>采购明细</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU编码</TableHead>
                <TableHead>商品名称</TableHead>
                <TableHead numeric>单价</TableHead>
                <TableHead numeric>数量</TableHead>
                <TableHead numeric>已收货</TableHead>
                <TableHead numeric>小计</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(order.items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono text-xs">{item.skuCode}</TableCell>
                  <TableCell>{item.productName}</TableCell>
                  <TableCell numeric>¥{item.unitPrice?.toLocaleString()}</TableCell>
                  <TableCell numeric>{item.quantity}</TableCell>
                  <TableCell numeric>{item.receivedQuantity}</TableCell>
                  <TableCell numeric>¥{item.totalPrice?.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {(order.items ?? []).length === 0 && (
            <EmptyState compact title="暂无采购明细" />
          )}
        </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
