import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/product', label: '商品' },
  { href: '/product/category', label: '分类' },
  { href: '/product/brand', label: '品牌' },
  { href: '/product/sku', label: 'SKU' },
  { href: '/product/attribute-template', label: '属性模板' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
