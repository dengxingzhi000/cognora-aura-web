'use client'

import { TableLoading } from '@/components/ui/table-shell'
import { EmptyState } from '@/components/ui/empty-state'
import { Pencil } from 'lucide-react'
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
import { useProductDetail } from '../hooks'

const statusMap: Record<
  string,
  { variant: 'success' | 'destructive' | 'secondary'; label: string }
> = {
  on_sale: { variant: 'success', label: '在售' },
  off_sale: { variant: 'destructive', label: '下架' },
  draft: { variant: 'secondary', label: '草稿' },
}

interface ProductDetailProps { id: string }

export default function ProductDetail({ id }: ProductDetailProps) {
  const { data: product, isLoading } = useProductDetail(id)
  const router = useRouter()
  if (!product) return null

  const status = statusMap[product.status]

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="商品中心"
        title="商品详情"
        description={'商品编码 ' + product.code}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => router.push('/product')}>
              返回
            </Button>
            <Button onClick={() => router.push('/product/' + id + '/edit')}>
              <Pencil />
              编辑
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="overview" className="gap-4">
        <TabsList>
          <TabsTrigger value="overview">概览</TabsTrigger>
          <TabsTrigger value="skus">SKU 列表</TabsTrigger>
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
                { label: '商品名称', value: product.name },
                { label: '商品编码', value: product.code },
                { label: '分类', value: product.categoryName },
                { label: '品牌', value: product.brandName || '-' },
                { label: '售价', value: '¥' + product.price?.toLocaleString() },
                {
                  label: '成本价',
                  value: product.costPrice ? '¥' + product.costPrice.toLocaleString() : '-',
                },
                {
                  label: '状态',
                  value: status ? <Badge variant={status.variant}>{status.label}</Badge> : '-',
                },
                { label: '描述', value: product.description || '-', span: 2 },
              ]}
            />
          )}
        </CardContent>
      </Card>

        </TabsContent>

        <TabsContent value="skus">
          <Card>
            <CardHeader>
              <CardTitle>SKU 列表</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU编码</TableHead>
                <TableHead>名称</TableHead>
                <TableHead numeric>价格</TableHead>
                <TableHead numeric>库存</TableHead>
                <TableHead className="text-center">状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(product.skus ?? []).map((sku) => (
                <TableRow key={sku.id}>
                  <TableCell className="font-mono text-xs">{sku.skuCode}</TableCell>
                  <TableCell>{sku.name}</TableCell>
                  <TableCell numeric>¥{sku.price?.toLocaleString()}</TableCell>
                  <TableCell numeric>{sku.stock}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={sku.status === 'active' ? 'success' : 'destructive'}>
                      {sku.status === 'active' ? '启用' : '禁用'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {(product.skus ?? []).length === 0 && (
            <EmptyState compact title="暂无 SKU" />
          )}
        </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
