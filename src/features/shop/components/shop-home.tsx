'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, ArrowUpRight, Search } from 'lucide-react'

import { productApiService } from '@/lib/api/services/product'
import { ProductCard } from './product-card'

const PAGE_SIZE = 12

function shortPrice(value: number | null | undefined) {
  if (value === null || value === undefined) return '—'
  return '¥' + Number(value).toFixed(2)
}

export default function ShopHome() {
  const router = useRouter()
  const [keyword, setKeyword] = useState('')

  const latestQuery = useQuery({
    queryKey: ['shop', 'home', 'latest'],
    queryFn: () => productApiService.search.latest({ page: 1, size: PAGE_SIZE }),
  })

  const hotQuery = useQuery({
    queryKey: ['shop', 'home', 'hot'],
    queryFn: () => productApiService.search.hot({ page: 1, size: PAGE_SIZE }),
  })

  const categoriesQuery = useQuery({
    queryKey: ['shop', 'home', 'categories'],
    queryFn: () => productApiService.listCategories(),
  })

  const categories = useMemo(
    () => (categoriesQuery.data?.records ?? []).slice(0, 8),
    [categoriesQuery.data]
  )

  const featured = hotQuery.data?.content?.[0]

  return (
    <div className="space-y-14">
      <section className="shop-hero">
        <div className="shop-hero__lead">
          <p className="shop-eyebrow">SCM Mall / 供应链直供</p>
          <h1 className="shop-display mt-4">
            把仓库里的好货，
            <br />
            摆到货架上
          </h1>
          <p className="shop-lede mt-4 max-w-[44ch]">
            商品、库存、购物车与订单实时联动。搜一件商品，加入购物车，提交订单，支付单同步生成。
          </p>

          <form
            className="shop-search mt-8 max-w-[420px]"
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              const trimmed = keyword.trim()
              router.push(
                trimmed ? '/shop/search?keyword=' + encodeURIComponent(trimmed) : '/shop/search'
              )
            }}
          >
            <Search className="size-4 shrink-0 text-[var(--shop-faint)]" aria-hidden />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索商品名称、编码或品牌"
              aria-label="搜索商品"
            />
          </form>

          {categories.length > 0 && (
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={'/shop/search?categoryId=' + category.id}
                  className="shop-catlink"
                >
                  {category.categoryName}
                </Link>
              ))}
              <Link href="/shop/search" className="shop-catlink font-medium">
                全部商品
                <ArrowRight className="size-3" aria-hidden />
              </Link>
            </div>
          )}
        </div>

        <div className="shop-hero__specimen">
          <p className="shop-eyebrow text-white/45">NEW THIS WEEK</p>

          <div className="shop-tag shop-tag--lg">
            <p className="shop-eyebrow">{featured ? '本期主推' : '货架整理中'}</p>
            <h2 className="shop-tag__name mt-2 line-clamp-2">
              {featured?.spuName ?? '新一批商品正在上架'}
            </h2>

            <div className="mt-4 flex items-end justify-between gap-4">
              <span className="shop-price shop-price--hero">{shortPrice(featured?.minPrice)}</span>
              <span className="shop-tag__barcode text-[var(--shop-ink)]" aria-hidden />
            </div>

            <p className="shop-meta mt-2">
              {featured
                ? (featured.spuCode ?? 'SKU —') + ' · 已售 ' + (featured.totalSales ?? 0)
                : '上架后即可直接加购'}
            </p>

            <Link
              href={featured ? '/shop/product/' + featured.id : '/shop/search'}
              className="shop-tag__cta"
            >
              {featured ? '查看商品' : '浏览全部商品'}
              <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <ProductSection
        eyebrow="NEW ARRIVALS"
        title="最新上架"
        description="按发布时间倒序，先看新货"
        products={latestQuery.data?.content ?? []}
        loading={latestQuery.isLoading}
        error={latestQuery.isError}
        actionHref="/shop/search"
        emptyTitle="还没有上架的商品"
        emptyHint="商品上架后会出现在这里。"
        errorTitle="商品暂时取不到"
        errorHint="刷新页面再试；如果一直这样，联系平台管理员。"
      />

      <ProductSection
        eyebrow="BEST SELLERS"
        title="热销商品"
        description="按累计销量排序，看看大家都在买什么"
        products={hotQuery.data?.content ?? []}
        loading={hotQuery.isLoading}
        error={hotQuery.isError}
        actionHref="/shop/search"
        emptyTitle="暂无销量数据"
        emptyHint="有成交后，热销榜会出现在这里。"
        errorTitle="商品暂时取不到"
        errorHint="刷新页面再试；如果一直这样，联系平台管理员。"
      />
    </div>
  )
}

function ProductSection({
  eyebrow,
  title,
  description,
  products,
  loading,
  error,
  actionHref,
  emptyTitle,
  emptyHint,
  errorTitle,
  errorHint,
}: {
  eyebrow: string
  title: string
  description: string
  products: import('@/lib/api/contracts/product').ProductSearchResult[]
  loading: boolean
  error: boolean
  actionHref: string
  emptyTitle: string
  emptyHint: string
  errorTitle: string
  errorHint: string
}) {
  return (
    <section className="space-y-5">
      <div className="shop-section__head">
        <div>
          <p className="shop-eyebrow">{eyebrow}</p>
          <h2 className="shop-title mt-1.5">{title}</h2>
          <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">{description}</p>
        </div>
        <Link href={actionHref} className="shop-more">
          全部商品
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      {loading ? (
        <div className="shop-shelf shop-shelf--4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="shop-skeleton" />
          ))}
        </div>
      ) : error ? (
        <div className="shop-empty">
          <p className="shop-empty__eyebrow">SHELF UNAVAILABLE</p>
          <p className="mt-3 text-sm font-medium">{errorTitle}</p>
          <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">{errorHint}</p>
        </div>
      ) : products.length === 0 ? (
        <div className="shop-empty">
          <p className="shop-empty__eyebrow">EMPTY SHELF</p>
          <p className="mt-3 text-sm font-medium">{emptyTitle}</p>
          <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">{emptyHint}</p>
        </div>
      ) : (
        <div className="shop-shelf shop-shelf--4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  )
}
