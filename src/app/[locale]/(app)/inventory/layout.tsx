import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/inventory', label: '库存' },
  { href: '/inventory/reservations', label: '预占' },
  { href: '/inventory/movements', label: '流水' },
  { href: '/inventory/alerts', label: '预警' },
  { href: '/inventory/batches', label: '效期' },
  { href: '/inventory/replenishment', label: '补货' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
