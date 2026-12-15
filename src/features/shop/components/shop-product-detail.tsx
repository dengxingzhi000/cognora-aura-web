'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { toast } from "@/lib/toast";
import { ArrowRight, Check, Minus, Plus, ShoppingCart } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { toApiError } from '@/lib/api/envelope'
import { mallApi, searchApi } from '@/lib/api/services/ecommerce'
import { productApiService } from '@/lib/api/services/product'
import { useAuthStore } from '@/stores/useAuthStore'
import { ProductCard } from './product-card'

export default function ShopProductDetail({ productId }: { productId: string }) {
  const userId = useAuthStore((state) => state.user?.id ?? null)
  const [selectedSkuId, setSelectedSkuId] = useState<string | null>(null)
  const [activeImage, setActiveImage] = useState(0)
  const [quantity, setQuantity] = useState(1)

  const spuQuery = useQuery({
    queryKey: ['shop', 'product', productId],
    queryFn: () => productApiService.getSpu(productId),
  })

  const skusQuery = useQuery({
    queryKey: ['shop', 'product', productId, 'skus'],
    queryFn: () => productApiService.listSkusBySpu(productId).catch(() => []),
  })

  const similarQuery = useQuery({
    queryKey: ['shop', 'product', productId, 'similar'],
    queryFn: () => {
      const numericId = Number(productId)
      if (!Number.isFinite(numericId)) return Promise.resolve([])
      return searchApi.similar(numericId, 8).catch(() => [])
    },
  })

  const spu = spuQuery.data
  const skus = useMemo(
    () => (skusQuery.data ?? []).filter((sku) => (sku.status ?? 1) === 1),
    [skusQuery.data]
  )
  const selectedSku =
    skus.find((sku) => String(sku.id) === selectedSkuId) ?? skus[0]

  const gallery = useMemo(() => {
    const values = [
      ...(spu?.images ?? '').split(','),
      spu?.mainImage,
      selectedSku?.imageUrl,
    ]
      .map((value) => value?.trim())
      .filter((value): value is string => !!value)
    return [...new Set(values)]
  }, [spu, selectedSku])

  const mainImage = gallery[activeImage] ?? gallery[0]
  const price = selectedSku?.sellingPrice ?? spu?.minPrice ?? 0
  const stock = selectedSku?.availableStock ?? selectedSku?.stock ?? spu?.totalStock ?? 0

  const addToCart = async () => {
    if (!userId) {
      toast.warning('请先登录后再加入购物车')
      return
    }
    if (!spu || !selectedSku) {
      toast.warning('该商品暂无可售 SKU')
      return
    }
    try {
      await mallApi.cart.add({
        userId,
        productId: Number(spu.id),
        skuId: Number(selectedSku.id),
        quantity,
      })
      toast.success('已加入购物车')
    } catch (error) {
      toast.error(toApiError(error).message)
    }
  }

  if (spuQuery.isLoading) {
    return (
      <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div className="shop-skeleton aspect-square" />
        <div className="space-y-4">
          <div className="h-3 w-24 bg-[var(--shop-well)]" />
          <div className="h-9 w-3/4 bg-[var(--shop-well)]" />
          <div className="h-32 w-full bg-[var(--shop-well)]" />
          <div className="h-12 w-full bg-[var(--shop-well)]" />
        </div>
      </div>
    )
  }

  if (spuQuery.isError || !spu) {
    return (
      <div className="shop-empty">
        <p className="shop-empty__eyebrow">PRODUCT UNAVAILABLE</p>
        <p className="mt-3 text-[15px] font-medium">商品不存在或已下架</p>
        <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">
          换一件商品看看，或回到首页重新挑选。
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link href="/shop">返回商城</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-14">
      <nav
        className="flex flex-wrap items-center gap-2 text-xs text-[var(--shop-mute)]"
        aria-label="面包屑"
      >
        <Link href="/shop" className="hover:text-[var(--shop-ink)]">
          商城首页
        </Link>
        <span aria-hidden>/</span>
        <Link href="/shop/search" className="hover:text-[var(--shop-ink)]">
          全部商品
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate text-[var(--shop-ink)]">{spu.spuName}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div className="space-y-3">
          <div className="flex aspect-square items-center justify-center overflow-hidden border border-[var(--shop-rule)] bg-[var(--shop-well)]">
            {mainImage ? (
              <img src={mainImage} alt={spu.spuName ?? '商品'} className="size-full object-cover" />
            ) : (
              <span className="font-serif text-7xl text-[var(--shop-ink)]/15" aria-hidden>
                {(spu.spuName ?? 'S').slice(0, 1)}
              </span>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {gallery.slice(0, 6).map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={'查看第 ' + (index + 1) + ' 张图片'}
                  aria-pressed={index === activeImage}
                  className={cn(
                    'size-16 shrink-0 overflow-hidden border bg-[var(--shop-well)] transition-colors',
                    index === activeImage
                      ? 'border-[var(--shop-ink)]'
                      : 'border-[var(--shop-rule)] hover:border-[var(--shop-ink)]/40'
                  )}
                >
                  <img src={url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="shop-eyebrow">{spu.brandId ? '品牌直供' : 'SCM MALL'}</p>
              <Badge variant={spu.status === 1 ? 'success' : 'secondary'}>
                {spu.status === 1 ? '在售' : '未上架'}
              </Badge>
            </div>
            <h1 className="shop-page-title mt-3 leading-[1.2]">{spu.spuName ?? '未命名商品'}</h1>
            <div className="mt-3 flex items-center gap-3">
              <span className="shop-meta">{spu.spuCode}</span>
              <span className="shop-tag__barcode text-[var(--shop-ink)]" aria-hidden />
            </div>
          </div>

          <div className="shop-tag shop-tag--lg">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="shop-eyebrow">PRICE</p>
                <p className="shop-price shop-price--hero mt-1">
                  ¥{Number(price ?? 0).toFixed(2)}
                </p>
              </div>
              <p className="shop-meta">
                库存 {stock} 件 · 已售 {spu.totalSales ?? 0}
              </p>
            </div>
          </div>

          {skus.length > 0 && (
            <div className="space-y-2">
              <p className="shop-eyebrow">规格</p>
              <div className="flex flex-wrap gap-2">
                {skus.map((sku) => {
                  const active = String(sku.id) === String(selectedSku?.id)
                  return (
                    <button
                      key={sku.id}
                      type="button"
                      onClick={() => setSelectedSkuId(String(sku.id))}
                      aria-pressed={active}
                      className="shop-choice"
                      data-active={active}
                    >
                      <span className="block text-xs font-medium">
                        {sku.skuName ?? sku.skuCode}
                      </span>
                      <span className="shop-meta mt-0.5 block">
                        ¥{Number(sku.sellingPrice ?? price).toFixed(2)} · 库存{' '}
                        {sku.availableStock ?? sku.stock ?? 0}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <span className="shop-eyebrow">数量</span>
            <div className="flex items-center border border-[var(--shop-rule)]">
              <button
                type="button"
                className="flex size-9 items-center justify-center text-[var(--shop-ink)] transition-colors hover:bg-[var(--shop-well)] disabled:opacity-40"
                aria-label="减少数量"
                disabled={quantity <= 1}
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              >
                <Minus className="size-3.5" aria-hidden />
              </button>
              <input
                value={quantity}
                onChange={(event) =>
                  setQuantity(Math.max(1, Number(event.target.value) || 1))
                }
                inputMode="numeric"
                aria-label="购买数量"
                className="h-9 w-12 border-0 bg-transparent text-center text-sm tabular-nums outline-none"
              />
              <button
                type="button"
                className="flex size-9 items-center justify-center text-[var(--shop-ink)] transition-colors hover:bg-[var(--shop-well)] disabled:opacity-40"
                aria-label="增加数量"
                disabled={stock > 0 && quantity >= stock}
                onClick={() =>
                  setQuantity((value) => (stock > 0 ? Math.min(stock, value + 1) : value + 1))
                }
              >
                <Plus className="size-3.5" aria-hidden />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              className="h-12 flex-1"
              disabled={!selectedSku || stock === 0}
              onClick={() => void addToCart()}
            >
              <ShoppingCart />
              {stock === 0 ? '暂时缺货' : '加入购物车'}
            </Button>
            <Button asChild variant="outline" className="h-12">
              <Link href="/shop/cart">
                <Check />
                去购物车
              </Link>
            </Button>
          </div>

          {spu.description && (
            <div className="border-t border-[var(--shop-rule)] pt-5">
              <p className="shop-eyebrow">商品描述</p>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-[var(--shop-ink-soft)]">
                {spu.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {(similarQuery.data?.length ?? 0) > 0 && (
        <section className="space-y-5">
          <div className="shop-section__head">
            <div>
              <p className="shop-eyebrow">YOU MAY ALSO LIKE</p>
              <h2 className="shop-title mt-1.5">相似商品</h2>
            </div>
            <Link href="/shop/search" className="shop-more">
              全部商品
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          <div className="shop-shelf shop-shelf--4">
            {similarQuery.data!.map((product) => (
              <ProductCard
                key={product.id ?? product.productId}
                product={{
                  id: String(product.productId),
                  spuName: product.title,
                  mainImage: product.mainImage,
                  minPrice: product.price,
                  maxPrice: product.price,
                  totalSales: product.salesCount,
                  totalStock: undefined,
                  brandName: product.brandName,
                  categoryName: product.categoryPath,
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
