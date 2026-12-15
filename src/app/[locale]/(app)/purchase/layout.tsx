import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/purchase', label: '采购订单' },
  { href: '/purchase/request', label: '申请' },
  { href: '/purchase/rfq', label: '询价' },
  { href: '/purchase/quotation', label: '报价' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
