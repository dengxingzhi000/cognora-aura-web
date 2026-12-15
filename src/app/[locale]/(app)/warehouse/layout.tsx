import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/warehouse', label: '仓库' },
  { href: '/warehouse/inbound', label: '入库' },
  { href: '/warehouse/outbound', label: '出库' },
  { href: '/warehouse/wave-picking', label: '拣货波次' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
