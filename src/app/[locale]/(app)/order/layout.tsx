import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/order', label: '订单' },
  { href: '/order/refund', label: '退款' },
  { href: '/order/payment', label: '支付' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
