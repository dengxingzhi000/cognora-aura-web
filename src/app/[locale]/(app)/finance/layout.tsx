import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/finance', label: '财务' },
  { href: '/finance/settlement', label: '结算' },
  { href: '/finance/invoice', label: '发票' },
  { href: '/finance/reconciliation', label: '对账' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
