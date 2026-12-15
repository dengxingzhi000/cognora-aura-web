import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/supplier', label: '供应商' },
  { href: '/supplier/audit', label: '准入' },
  { href: '/supplier/category', label: '分类' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
