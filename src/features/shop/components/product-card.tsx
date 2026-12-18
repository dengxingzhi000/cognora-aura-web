import Link from 'next/link'

import { cn } from '@/lib/utils'
import type { ProductSearchResult } from '@/lib/api/contracts/product'

function priceLabel(product: ProductSearchResult) {
  const min = product.minPrice
  const max = product.maxPrice
  if (min === null || min === undefined) return '价格待定'
  if (max !== null && max !== undefined && max !== min) {
    return '¥' + Number(min).toFixed(2) + ' – ¥' + Number(max).toFixed(2)
  }
  return '¥' + Number(min).toFixed(2)
}

export function ProductCard({
  product,
  className,
}: {
  product: ProductSearchResult
  className?: string
}) {
  const soldOut = product.totalStock === 0

  return (
    <Link
      href={'/shop/product/' + product.id}
      className={cn('shop-card', className)}
      aria-label={product.spuName ?? '未命名商品'}
    >
      <div className="shop-card__media">
        {product.mainImage ? (
          <img src={product.mainImage} alt={product.spuName ?? '商品'} loading="lazy" />
        ) : (
          <div className="flex size-full items-center justify-center">
            <span className="font-serif text-5xl text-[var(--shop-ink)]/15" aria-hidden>
              {(product.spuName ?? 'S').slice(0, 1)}
            </span>
          </div>
        )}
        {soldOut && <span className="shop-card__sold">缺货</span>}
      </div>

      <div className="shop-card__body">
        <p className="shop-card__brand">
          {product.brandName || product.categoryName || product.spuCode || 'SCM MALL'}
        </p>
        <h3 className="shop-card__name">{product.spuName ?? '未命名商品'}</h3>

        <div className="shop-tag shop-tag--card mt-auto">
          <div className="shop-card__pricerow">
            <span className="shop-price shop-price--card">{priceLabel(product)}</span>
            <span className="shop-meta whitespace-nowrap">已售 {product.totalSales ?? 0}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
