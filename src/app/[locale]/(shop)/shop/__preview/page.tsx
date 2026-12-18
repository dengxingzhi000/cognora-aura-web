import { ProductCard } from '@/features/shop/components/product-card'
import type { ProductSearchResult } from '@/lib/api/contracts/product'

const FIXTURES = [
  {
    id: '1',
    spuName: '原木折叠收纳箱 40L 加厚款',
    mainImage: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'800'%20height%3D'800'%3E%3Cdefs%3E%3ClinearGradient%20id%3D'g'%20x1%3D'0'%20y1%3D'0'%20x2%3D'1'%20y2%3D'1'%3E%3Cstop%20offset%3D'0'%20stop-color%3D'%23e9e2d6'%2F%3E%3Cstop%20offset%3D'1'%20stop-color%3D'%23cfc6b6'%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D'800'%20height%3D'800'%20fill%3D'url(%23g)'%2F%3E%3Ccircle%20cx%3D'520'%20cy%3D'280'%20r%3D'170'%20fill%3D'rgba(255%2C255%2C255%2C0.55)'%2F%3E%3Crect%20x%3D'150'%20y%3D'430'%20width%3D'420'%20height%3D'230'%20fill%3D'rgba(17%2C17%2C17%2C0.08)'%2F%3E%3C%2Fsvg%3E",
    minPrice: 128,
    maxPrice: 158,
    totalSales: 1264,
    totalStock: 32,
    brandName: '箱造',
    categoryName: '家居收纳',
    spuCode: 'SPU-100234',
  },
  {
    id: '2',
    spuName: '不锈钢真空保温杯 500ml 直饮盖',
    mainImage: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'800'%20height%3D'800'%3E%3Cdefs%3E%3ClinearGradient%20id%3D'g'%20x1%3D'0'%20y1%3D'0'%20x2%3D'1'%20y2%3D'1'%3E%3Cstop%20offset%3D'0'%20stop-color%3D'%23dfe4e8'%2F%3E%3Cstop%20offset%3D'1'%20stop-color%3D'%23b8c1c8'%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D'800'%20height%3D'800'%20fill%3D'url(%23g)'%2F%3E%3Ccircle%20cx%3D'520'%20cy%3D'280'%20r%3D'170'%20fill%3D'rgba(255%2C255%2C255%2C0.55)'%2F%3E%3Crect%20x%3D'150'%20y%3D'430'%20width%3D'420'%20height%3D'230'%20fill%3D'rgba(17%2C17%2C17%2C0.08)'%2F%3E%3C%2Fsvg%3E",
    minPrice: 89,
    maxPrice: 89,
    totalSales: 3210,
    totalStock: 0,
    brandName: '北岭',
    categoryName: '杯壶',
    spuCode: 'SPU-100315',
  },
  {
    id: '3',
    spuName: '商用咖啡豆 中深烘 拼配 1kg',
    mainImage: undefined,
    minPrice: 0,
    maxPrice: 0,
    totalSales: 0,
    totalStock: 12,
    brandName: undefined,
    categoryName: '咖啡',
    spuCode: 'SPU-100422',
  },
  {
    id: '4',
    spuName: '折叠露营椅 加宽扶手 承重 150kg',
    mainImage: undefined,
    minPrice: 219,
    maxPrice: 259,
    totalSales: 482,
    totalStock: 8,
    brandName: '野集',
    categoryName: '户外',
    spuCode: 'SPU-100508',
  },
] as unknown as ProductSearchResult[]

export default function ShopPreviewPage() {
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
          <div className="shop-search mt-8 max-w-[420px]">
            <span className="text-sm text-[var(--shop-faint)]">搜索商品名称、编码或品牌</span>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5">
            {['家居收纳', '杯壶', '咖啡', '户外', '清洁', '厨房'].map((item) => (
              <span key={item} className="shop-catlink">
                {item}
              </span>
            ))}
          </div>
        </div>
        <div className="shop-hero__specimen">
          <p className="shop-eyebrow text-white/45">NEW THIS WEEK</p>
          <div className="shop-tag shop-tag--lg">
            <p className="shop-eyebrow">本期主推</p>
            <h2 className="shop-tag__name mt-2">不锈钢真空保温杯 500ml 直饮盖</h2>
            <div className="mt-4 flex items-end justify-between gap-4">
              <span className="shop-price shop-price--hero">¥89.00</span>
              <span className="shop-tag__barcode text-[var(--shop-ink)]" aria-hidden />
            </div>
            <p className="shop-meta mt-2">SPU-100315 · 已售 3210</p>
            <span className="shop-tag__cta">查看商品 →</span>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="shop-section__head">
          <div>
            <p className="shop-eyebrow">BEST SELLERS</p>
            <h2 className="shop-title mt-1.5">热销商品</h2>
            <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">按累计销量排序，看看大家都在买什么</p>
          </div>
          <span className="shop-more">全部商品 →</span>
        </div>
        <div className="shop-shelf shop-shelf--4">
          {FIXTURES.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <p className="shop-eyebrow">ORDER SUMMARY</p>
          <div className="shop-receipt">
            <div className="shop-receipt__row">
              <span>商品件数</span>
              <span className="tabular-nums">3 件</span>
            </div>
            <div className="shop-receipt__row">
              <span>商品合计</span>
              <span className="tabular-nums">¥406.00</span>
            </div>
            <div className="shop-receipt__rule" />
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm">应付合计</span>
              <span className="shop-price shop-price--total">¥406.00</span>
            </div>
          </div>
        </div>
        <div className="shop-empty">
          <p className="shop-empty__eyebrow">EMPTY CART</p>
          <p className="mt-3 text-[15px] font-medium">购物车还是空的</p>
          <p className="mt-1 text-xs text-[var(--shop-ink-soft)]">去挑几件商品，加进来再结算。</p>
        </div>
      </section>
    </div>
  )
}
