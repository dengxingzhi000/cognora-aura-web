import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/logistics', label: '运单' },
  { href: '/logistics/reconciliation', label: '运费对账' },
  { href: '/logistics/tracking', label: '跟踪' },
  { href: '/logistics/carrier', label: '承运商' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
