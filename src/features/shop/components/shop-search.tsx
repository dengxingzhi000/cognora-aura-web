'use client'

import { useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { productApiService } from '@/lib/api/services/product'
import { ProductCard } from './product-card'

const PAGE_SIZE = 20
const ALL = '__all__'

export default function ShopSearch() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const keyword = searchParams.get('keyword') ?? ''
  const categoryId = searchParams.get('categoryId') ?? undefined
  const brandId = searchParams.get('brandId') ?? undefined
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [draft, setDraft] = useState(keyword)

  const categoriesQuery = useQuery({
    queryKey: ['shop', 'search', 'categories'],
    queryFn: () => productApiService.listCategories(),
  })

  const resultQuery = useQuery({
    queryKey: ['shop', 'search', keyword, categoryId, brandId, page],
    queryFn: () => {
      if (keyword) {
        return productApiService.search.quick({ keyword, page, size: PAGE_SIZE })
      }
      if (categoryId) {
        return productApiService.search.byCategory(categoryId, {
          page,
          size: PAGE_SIZE,
        })
      }
      if (brandId) {
        return productApiService.search.byBrand(brandId, {
          page,
          size: PAGE_SIZE,
        })
      }
      return productApiService.search.latest({ page, size: PAGE_SIZE })
    },
  })

  const categories = useMemo(
    () => categoriesQuery.data?.records ?? [],
    [categoriesQuery.data]
  )

  const goto = (next: Record<string, string | undefined>) => {
    const params = new URLSearchParams()
    if (next.keyword) params.set('keyword', next.keyword)
    if (next.categoryId) params.set('categoryId', next.categoryId)
    if (next.brandId) params.set('brandId', next.brandId)
    if (next.page) params.set('page', next.page)
    const query = params.toString()
    router.push(query ? '/shop/search?' + query : '/shop/search')
  }

  const products = resultQuery.data?.content ?? []
  const total = resultQuery.data?.totalElements ?? 0
  const pageCount = Math.max(1, resultQuery.data?.totalPages ?? 1)
  const activeCategory = categories.find((category) => category.id === categoryId)
  const label = keyword
    ? '“' + keyword + '” 的搜索结果'
    : activeCategory
      ? activeCategory.categoryName
      : brandId
        ? '品牌商品'
        : '全部商品'
  const filtered = Boolean(keyword || categoryId || brandId)

  return (
    <div className="space-y-9">
      <div className="flex flex-wrap items-end gap-4 border-b border-[var(--shop-rule)] pb-5">
        <form
          className="shop-search min-w-[220px] flex-1"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            goto({ keyword: draft.trim() || undefined })
          }}
        >
          <Search className="size-4 shrink-0 text-[var(--shop-faint)]" aria-hidden />
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="搜索商品名称、编码或品牌"
            aria-label="搜索商品"
          />
        </form>

        <div className="flex shrink-0 items-center gap-3">
          <Select
            value={categoryId ?? ALL}
            onValueChange={(value) =>
              goto({
                keyword: keyword || undefined,
                categoryId: value === ALL ? undefined : value,
              })
            }
          >
            <SelectTrigger className="h-9 w-40 text-xs" aria-label="按分类筛选">
              <SelectValue placeholder="全部分类" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部分类</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.categoryName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {filtered && (
            <button
              type="button"
              onClick={() => router.push('/shop/search')}
              className="inline-flex items-center gap-1 text-xs text-[var(--shop-mute)] underline-offset-4 hover:text-[var(--shop-ink)] hover:underline"
            >
              <X className="size-3.5" aria-hidden />
              清除筛选
            </button>
          )}
        </div>
      </div>

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="shop-eyebrow">CATALOGUE</p>
          <h1 className="shop-page-title mt-2">{label}</h1>
        </div>
        <p className="shop-meta">{total} 件商品</p>
      </header>

      {resultQuery.isLoading ? (
        <div className="shop-shelf shop-shelf--4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="shop-skeleton" />
          ))}
        </div>
      ) : resultQuery.isError ? (
        <div className="shop-empty">
          <p className="shop-empty__eyebrow">SHELF UNAVAILABLE</p>
          <p className="mt-3 text-sm font-medium">商品暂时取不到</p>
          <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">
            刷新页面再试；如果一直这样，联系平台管理员。
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="shop-empty">
          <p className="shop-empty__eyebrow">NOTHING ON THIS SHELF</p>
          <p className="mt-3 text-sm font-medium">没有找到匹配的商品</p>
          <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">
            换一个关键词，或清除筛选后浏览全部商品。
          </p>
          {filtered && (
            <Button variant="outline" size="sm" className="mt-4" onClick={() => router.push('/shop/search')}>
              浏览全部商品
            </Button>
          )}
        </div>
      ) : (
        <div className="shop-shelf shop-shelf--4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() =>
              goto({
                keyword: keyword || undefined,
                categoryId,
                brandId,
                page: String(page - 1),
              })
            }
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
            onClick={() =>
              goto({
                keyword: keyword || undefined,
                categoryId,
                brandId,
                page: String(page + 1),
              })
            }
          >
            下一页
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  )
}
